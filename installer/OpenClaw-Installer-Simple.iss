; OpenClaw 智能安装器 - 简化版
; 使用 Inno Setup 6.x 编译
; 编译命令：iscc OpenClaw-Installer-Simple.iss

[Setup]
AppName=OpenClaw 一键部署助手
AppVersion=1.0.0
AppPublisher=OpenClaw Team
DefaultDirName={autopf}\OpenClaw
DefaultGroupName=OpenClaw
OutputDir=Output
OutputBaseFilename=OpenClaw-Installer
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Default.isl"

[Files]
; PowerShell 安装脚本
Source: "detect-and-install.ps1"; DestDir: "{tmp}"; Flags: ignoreversion
; 主程序包
Source: "OpenClaw-Deploy.zip"; DestDir: "{tmp}"; Flags: ignoreversion

[Icons]
Name: "{group}\OpenClaw"; Filename: "{app}\start.bat"
Name: "{autodesktop}\OpenClaw"; Filename: "{app}\start.bat"

[Code]
var
  InstallDirPage: TInputDirWizardPage;

// 检测 Node.js
function IsNodeInstalled: Boolean;
var
  ResultCode: Integer;
begin
  Result := Exec('node', '--version', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

// 创建自定义页面
procedure InitializeWizard;
begin
  InstallDirPage := CreateInputDirPage(wpSelectDir,
    '选择安装目录', '请选择 OpenClaw 的安装位置',
    '将安装到以下目录：',
    False, '');
  InstallDirPage.Add('');
  InstallDirPage.Values[0] := ExpandConstant('{autopf}\OpenClaw');
end;

// 检测环境
function InitializeSetup: Boolean;
var
  UserChoice: Integer;
begin
  Result := True;
  
  if not IsNodeInstalled then
  begin
    UserChoice := MsgBox('未检测到 Node.js（v18+），是否自动安装？' + #13#10 + #13#10 + '点击"是"将打开 Node.js 下载页面', mbConfirmation, MB_YESNO);
    
    if UserChoice = IDYES then
    begin
      ShellExec('open', 'https://registry.npmmirror.com/-/binary/node/latest-v20.x/node-v20.10.0-x64.msi', '', '', SW_SHOWNORMAL, ewNoWait, TExecResult);
      MsgBox('Node.js 下载已开始，安装完成后请重新运行此安装程序', mbInformation, MB_OK);
      Result := False;
    end
    else
    begin
      MsgBox('请先手动安装 Node.js：https://nodejs.org/', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

// 安装完成后
procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if CurStep = ssPostInstall then
  begin
    // 运行 PowerShell 安装脚本
    if Exec('powershell.exe', '-ExecutionPolicy Bypass -File "{tmp}\detect-and-install.ps1" -SkipNodeCheck -InstallDir "' + InstallDirPage.Values[0] + '"', '', SW_SHOWNORMAL, ewWaitUntilTerminated, ResultCode) then
    begin
      if MsgBox('安装完成！是否立即启动 OpenClaw？', mbConfirmation, MB_YESNO) = IDYES then
      begin
        ShellExec('open', InstallDirPage.Values[0] + '\start.bat', '', InstallDirPage.Values[0], SW_SHOWNORMAL, ewNoWait, TExecResult);
      end;
    end;
  end;
end;
