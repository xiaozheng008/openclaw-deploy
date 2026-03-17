; OpenClaw 智能安装器
; 版本：1.0.0
; 使用 Inno Setup 6.x 编译

[Setup]
AppName=OpenClaw 一键部署助手
AppVersion=1.0.0
AppPublisher=OpenClaw Team
AppPublisherURL=http://openclaw.ai
AppSupportURL=http://openclaw.ai/support
AppUpdatesURL=http://openclaw.ai/update
DefaultDirName={autopf}\OpenClaw
DefaultGroupName=OpenClaw
AllowNoIcons=yes
LicenseFile=
OutputDir=Output
OutputBaseFilename=OpenClaw-Installer
SetupIconFile=
UninstallDisplayIcon={app}\OpenClaw.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Default.isl"

[Files]
; 主程序包
Source: "OpenClaw-Deploy.zip"; DestDir: "{app}"; Flags: ignoreversion
; PowerShell 检测脚本
Source: "detect-and-install.ps1"; DestDir: "{tmp}"; Flags: ignoreversion
; Node.js 安装包（在线下载，不打包）

[Icons]
Name: "{group}\OpenClaw"; Filename: "{app}\start.bat"; IconFilename: "{app}\icon.ico"
Name: "{autodesktop}\OpenClaw"; Filename: "{app}\start.bat"; IconFilename: "{app}\icon.ico"
Name: "{group}\卸载 OpenClaw"; Filename: "{uninstallexe}"

[Code]
// 全局变量
var
  NodeInstallPage: TOutputMsgWizardPage;
  NodeDownloadPage: TOutputMsgWizardPage;

// 检测 Node.js 是否已安装
function IsNodeInstalled: Boolean;
var
  ResultCode: Integer;
begin
  Result := Exec('node', '--version', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

// 获取 Node.js 版本
function GetNodeVersion: String;
var
  ResultCode: Integer;
  Output: String;
begin
  if Exec('node', '--version', '', SW_HIDE, ewWaitUntilTerminated, ResultCode) then
  begin
    Result := '已安装';
  end
  else
  begin
    Result := '未安装';
  end;
end;

// 下载 Node.js
function DownloadNodeJS: Boolean;
var
  ResultCode: Integer;
begin
  Log('开始下载 Node.js...');
  
  // 使用国内镜像（阿里云）
  Result := ShellExec('open', 'https://registry.npmmirror.com/-/binary/node/latest-v20.x/node-v20.10.0-x64.msi', '', '{tmp}', SW_SHOWNORMAL, ewNoWait, ResultCode);
  
  if Result then
  begin
    Log('Node.js 下载链接已打开');
  end
  else
  begin
    Log('Node.js 下载失败');
  end;
end;

// 安装 Node.js
function InstallNodeJS: Boolean;
var
  ResultCode: Integer;
begin
  Log('开始安装 Node.js...');
  
  // 静默安装
  Result := Exec('msiexec', '/i "{tmp}\node-v20.10.0-x64.msi" /qn', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  
  if Result and (ResultCode = 0) then
  begin
    Log('Node.js 安装成功');
    Result := True;
  end
  else
  begin
    Log('Node.js 安装失败，错误代码：' + IntToStr(ResultCode));
    Result := False;
  end;
end;

// 检测环境
function CheckEnvironment: Boolean;
var
  NodeVersion: String;
  UserChoice: Integer;
begin
  Result := True;
  
  // 检测 Node.js
  if not IsNodeInstalled then
  begin
    Log('未检测到 Node.js');
    
    // 询问用户是否自动安装
    UserChoice := MsgBox('未检测到 Node.js（v18+），是否自动下载安装？' + #13#10 + #13#10 + '点击"是"将自动下载并安装 Node.js v20 LTS' + #13#10 + '点击"否"需要先手动安装 Node.js', mbConfirmation, MB_YESNO);
    
    if UserChoice = IDYES then
    begin
      // 用户同意自动安装
      NodeDownloadPage := CreateOutputMsgPage(wpInstalling, '正在下载 Node.js', '正在从阿里云镜像下载 Node.js v20 LTS...', '');
      NodeDownloadPage.Show;
      
      // 下载 Node.js
      if not DownloadNodeJS then
      begin
        NodeDownloadPage.Hide;
        MsgBox('Node.js 下载失败，请检查网络连接', mbError, MB_OK);
        Result := False;
        Exit;
      end;
      
      NodeDownloadPage.Hide;
      
      // 安装 Node.js
      NodeInstallPage := CreateOutputMsgPage(wpInstalling, '正在安装 Node.js', '正在静默安装 Node.js v20 LTS...', '');
      NodeInstallPage.Show;
      
      if not InstallNodeJS then
      begin
        NodeInstallPage.Hide;
        MsgBox('Node.js 安装失败，请手动安装：https://nodejs.org/', mbError, MB_OK);
        Result := False;
        Exit;
      end;
      
      NodeInstallPage.Hide;
      
      MsgBox('Node.js 安装成功！', mbInformation, MB_OK);
    end
    else
    begin
      // 用户拒绝自动安装
      MsgBox('请先手动安装 Node.js v18+：' + #13#10 + #13#10 + '1. 访问 https://nodejs.org/' + #13#10 + '2. 下载并安装 Node.js LTS' + #13#10 + '3. 重新运行此安装程序', mbError, MB_OK);
      Result := False;
      Exit;
    end;
  end
  else
  begin
    Log('Node.js 已安装：' + GetNodeVersion);
  end;
end;

// 安装初始化
function InitializeSetup: Boolean;
begin
  Result := CheckEnvironment;
end;

// 安装完成后
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    // 安装完成后询问是否启动
    if MsgBox('安装完成！是否立即启动 OpenClaw？', mbConfirmation, MB_YESNO) = IDYES then
    begin
      ShellExec('open', '{app}\start.bat', '', '{app}', SW_SHOWNORMAL, ewNoWait, TExecResult);
    end;
  end;
end;

[Run]
Filename: "{app}\install.bat"; Description: "安装 OpenClaw"; Flags: runhidden waituntilterminated
