; OpenClaw AI 私人助理 - 安装程序
; 使用 Inno Setup 6.x 编译

[Setup]
AppName=OpenClaw AI 私人助理
AppVersion=1.0.0
AppPublisher=OpenClaw Team
AppPublisherURL=http://openclaw.ai
DefaultDirName={autopf}\OpenClaw
DefaultGroupName=OpenClaw
AllowNoIcons=yes
OutputDir=Output
OutputBaseFilename=OpenClaw-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64
SetupIconFile=compiler:DefaultIcon.ico
UninstallDisplayIcon={app}\OpenClaw.exe

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Default.isl"

[Files]
; Node.js 运行时
Source: "node\node.exe"; DestDir: "{app}\node"; Flags: ignoreversion
Source: "node\npm.cmd"; DestDir: "{app}\node"; Flags: ignoreversion
Source: "node\npx.cmd"; DestDir: "{app}\node"; Flags: ignoreversion
Source: "node\node_modules\*"; DestDir: "{app}\node\node_modules"; Flags: ignoreversion recursesubdirs

; OpenClaw 主程序
Source: "launcher.js"; DestDir: "{app}"
Source: "package.json"; DestDir: "{app}"
Source: "Start-OpenClaw.bat"; DestDir: "{app}"
Source: "src\*"; DestDir: "{app}\src"
Source: "admin\*"; DestDir: "{app}\admin"; Flags: recursesubdirs
Source: "config\*"; DestDir: "{app}\config"; Flags: recursesubdirs
Source: "scripts\*"; DestDir: "{app}\scripts"; Flags: recursesubdirs
Source: "skills\*"; DestDir: "{app}\skills"; Flags: recursesubdirs

[Icons]
Name: "{group}\OpenClaw AI 私人助理"; Filename: "{app}\Start-OpenClaw.bat"; WorkingDir: "{app}"
Name: "{autodesktop}\OpenClaw AI 私人助理"; Filename: "{app}\Start-OpenClaw.bat"; WorkingDir: "{app}"
Name: "{group}\卸载 OpenClaw"; Filename: "{uninstallexe}"

[Run]
Filename: "{app}\Start-OpenClaw.bat"; Description: "启动 OpenClaw AI 私人助理"; Flags: postinstall skipifsilent nowait

[Code]
var
  SuccessPage: TOutputMsgWizardPage;

procedure InitializeWizard;
begin
  SuccessPage := CreateOutputMsgPage(wpInstalling, '安装完成', '正在启动 OpenClaw AI 私人助理...', '');
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if CurStep = ssPostInstall then
  begin
    // 创建初始配置文件
    if not DirExists(ExpandConstant('{app}\config')) then
    begin
      CreateDir(ExpandConstant('{app}\config'));
    end;
    
    // 显示完成页面
    SuccessPage.Show;
  end;
end;
