/**
 * 技能市场模块
 * 管理技能的上传、下载、安装、更新
 * 版本：v1.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class SkillMarket {
    constructor(config) {
        this.marketUrl = config.marketUrl || 'https://market.openclaw.ai';
        this.skillsDir = config.skillsDir || path.join(__dirname, '../skills');
        this.cacheFile = path.join(__dirname, '../config/skills-cache.json');
        this.cache = this.loadCache();
        
        // 确保技能目录存在
        if (!fs.existsSync(this.skillsDir)) {
            fs.mkdirSync(this.skillsDir, { recursive: true });
        }
    }

    // 加载缓存
    loadCache() {
        try {
            if (fs.existsSync(this.cacheFile)) {
                return JSON.parse(fs.readFileSync(this.cacheFile, 'utf8'));
            }
        } catch (error) {
            console.error('加载技能缓存失败:', error.message);
        }
        return { skills: [], lastUpdate: 0 };
    }

    // 保存缓存
    saveCache() {
        try {
            fs.writeFileSync(this.cacheFile, JSON.stringify(this.cache, null, 2), 'utf8');
        } catch (error) {
            console.error('保存技能缓存失败:', error.message);
        }
    }

    // 获取技能列表
    async getSkillsList() {
        // 优先从缓存获取（缓存 1 小时）
        if (this.cache.skills.length > 0 && Date.now() - this.cache.lastUpdate < 3600000) {
            return this.cache.skills;
        }

        try {
            const response = await fetch(`${this.marketUrl}/api/skills/list`);
            const result = await response.json();
            
            if (result.skills) {
                this.cache = {
                    skills: result.skills,
                    lastUpdate: Date.now()
                };
                this.saveCache();
                return result.skills;
            }
        } catch (error) {
            console.error('获取技能列表失败:', error.message);
            // 返回缓存
            return this.cache.skills;
        }
        
        return [];
    }

    // 搜索技能
    async searchSkills(keyword, category) {
        const skills = await this.getSkillsList();
        
        return skills.filter(skill => {
            const matchKeyword = !keyword || 
                skill.name.toLowerCase().includes(keyword.toLowerCase()) ||
                skill.displayName.toLowerCase().includes(keyword.toLowerCase()) ||
                skill.tags.some(tag => tag.toLowerCase().includes(keyword.toLowerCase()));
            
            const matchCategory = !category || skill.category === category;
            
            return matchKeyword && matchCategory;
        });
    }

    // 获取技能详情
    async getSkillDetail(skillId) {
        const skills = await this.getSkillsList();
        return skills.find(s => s.id === skillId);
    }

    // 下载技能
    async downloadSkill(skillId) {
        const skillInfo = await this.getSkillDetail(skillId);
        
        if (!skillInfo) {
            throw new Error(`技能不存在：${skillId}`);
        }

        const skillPath = path.join(this.skillsDir, skillInfo.name);
        
        // 检查是否已安装
        if (fs.existsSync(skillPath)) {
            console.log(`技能已安装，检查更新...`);
            const localVersion = this.getLocalSkillVersion(skillInfo.name);
            if (localVersion === skillInfo.version) {
                return { installed: true, path: skillPath, updated: false };
            }
            console.log(`发现新版本：${localVersion} → ${skillInfo.version}`);
        }

        // 下载技能包
        const downloadUrl = `${this.marketUrl}/api/skills/${skillId}/download`;
        const response = await fetch(downloadUrl);
        const skillData = await response.json();
        
        // 创建技能目录
        if (!fs.existsSync(skillPath)) {
            fs.mkdirSync(skillPath, { recursive: true });
        }

        // 写入文件
        if (skillData.files) {
            for (const [filename, content] of Object.entries(skillData.files)) {
                const filePath = path.join(skillPath, filename);
                const dir = path.dirname(filePath);
                if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                }
                fs.writeFileSync(filePath, content, 'utf8');
            }
        }

        // 写入元数据
        const metadataPath = path.join(skillPath, 'skill.json');
        fs.writeFileSync(metadataPath, JSON.stringify(skillInfo, null, 2), 'utf8');

        // 安装依赖
        if (skillData.dependencies) {
            console.log('安装依赖...');
            try {
                execSync(`npm install ${skillData.dependencies.join(' ')}`, {
                    cwd: skillPath,
                    stdio: 'ignore'
                });
            } catch (error) {
                console.error('依赖安装失败:', error.message);
            }
        }

        return { installed: true, path: skillPath, updated: true, version: skillInfo.version };
    }

    // 获取本地技能版本
    getLocalSkillVersion(skillName) {
        const metadataPath = path.join(this.skillsDir, skillName, 'skill.json');
        try {
            if (fs.existsSync(metadataPath)) {
                const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
                return metadata.version;
            }
        } catch (error) {
            // ignore
        }
        return null;
    }

    // 卸载技能
    uninstallSkill(skillName) {
        const skillPath = path.join(this.skillsDir, skillName);
        
        if (!fs.existsSync(skillPath)) {
            throw new Error(`技能未安装：${skillName}`);
        }

        // 删除技能目录
        fs.rmSync(skillPath, { recursive: true, force: true });
        
        return { uninstalled: true, skillName };
    }

    // 列出已安装技能
    listInstalledSkills() {
        const installed = [];
        
        if (fs.existsSync(this.skillsDir)) {
            const items = fs.readdirSync(this.skillsDir);
            
            for (const item of items) {
                const skillPath = path.join(this.skillsDir, item);
                const metadataPath = path.join(skillPath, 'skill.json');
                
                if (fs.existsSync(metadataPath)) {
                    try {
                        const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
                        installed.push({
                            name: item,
                            ...metadata,
                            installed: true
                        });
                    } catch (error) {
                        // ignore invalid metadata
                    }
                }
            }
        }
        
        return installed;
    }

    // 验证技能安全性
    async verifySkillSecurity(skillId) {
        const skillInfo = await this.getSkillDetail(skillId);
        
        if (!skillInfo) {
            return { valid: false, error: '技能不存在' };
        }

        // 检查权限
        const dangerousPermissions = ['exec_unrestricted', 'network_unrestricted', 'file_full_access'];
        const hasDangerous = skillInfo.permissions?.some(p => dangerousPermissions.includes(p));
        
        // 检查审核状态
        if (skillInfo.verified !== true) {
            return { 
                valid: false, 
                warning: '技能未通过官方审核',
                hasDangerousPermissions: hasDangerous
            };
        }

        return { valid: true, hasDangerousPermissions: hasDangerous };
    }

    // 获取技能分类
    async getCategories() {
        const skills = await this.getSkillsList();
        const categories = {};
        
        for (const skill of skills) {
            const cat = skill.category || '其他';
            if (!categories[cat]) {
                categories[cat] = 0;
            }
            categories[cat]++;
        }
        
        return categories;
    }
}

// 导出
module.exports = SkillMarket;

// 命令行工具
if (require.main === module) {
    const command = process.argv[2];
    const arg = process.argv[3];
    
    const market = new SkillMarket({});
    
    switch (command) {
        case 'list':
            market.getSkillsList().then(skills => {
                console.log('可用技能:');
                skills.forEach(s => console.log(`  - ${s.displayName} (${s.name})`));
            });
            break;
            
        case 'install':
            if (!arg) {
                console.error('请指定技能 ID');
                process.exit(1);
            }
            market.downloadSkill(arg).then(result => {
                console.log('技能安装完成:', result);
            }).catch(err => {
                console.error('安装失败:', err.message);
            });
            break;
            
        case 'uninstall':
            if (!arg) {
                console.error('请指定技能名称');
                process.exit(1);
            }
            market.uninstallSkill(arg);
            console.log('技能已卸载');
            break;
            
        case 'installed':
            const installed = market.listInstalledSkills();
            console.log('已安装技能:');
            installed.forEach(s => console.log(`  - ${s.displayName} v${s.version}`));
            break;
            
        default:
            console.log('用法：node skill-market.js <command> [args]');
            console.log('命令:');
            console.log('  list        - 列出可用技能');
            console.log('  install     - 安装技能');
            console.log('  uninstall   - 卸载技能');
            console.log('  installed   - 列出已安装技能');
    }
}
