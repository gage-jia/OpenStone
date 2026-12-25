#!/bin/zsh
# 使用本机签名配置安装或更新。升级时请保留原账号、应用标识和手机上的应用。
set -euo pipefail
umask 077
cd "${0:A:h}"
fail() {
  print -u2 -- "$1"
  exit 1
}
if (( $# > 1 )) || [[ -n "${1:-}" && "$1" != "--check" ]]; then
  fail "用法  ./续签安装.command [--check]"
fi
[[ -f OpenStone.xcodeproj/project.pbxproj && -s App/index.html && -s App/Assets.xcassets/AppIcon.appiconset/Contents.json ]] ||
  fail "请保留完整项目文件夹，在文件夹内双击本脚本。"
xcrun -f devicectl >/dev/null 2>&1 || fail "请先在 Xcode 的设置中选择 Command Line Tools 版本。"
scratch=$(mktemp -d "${TMPDIR:-/tmp}/OpenStoneBuild.XXXXXXXX")
trap 'rm -r -- "$scratch"' EXIT
phoneList="$scratch/devices.json"
display() { plutil -extract "result.devices.0.$1" raw -o - "$phoneList"; }

echo "OpenStone · 请保持 iPhone 解锁并连接 Mac。"
xcrun devicectl list devices --timeout 20 --quiet --json-output "$phoneList"   --filter "hardwareProperties.deviceType == 'iPhone' AND connectionProperties.pairingState == 'paired' AND connectionProperties.tunnelState != 'unavailable'" ||
  fail "未能读取设备列表。请打开 Xcode 查看设备连接状态。"
count=$(plutil -extract result.devices raw -o - "$phoneList")
(( count > 0 )) || fail "请用数据线连接 iPhone、解锁并信任这台 Mac 后重试。"
(( count == 1 )) || fail "发现多部可用的 iPhone。请仅保留要安装的 iPhone 连接再重试。"
[[ "$(display deviceProperties.developerModeStatus)" == "enabled" ]] || fail "请先在 iPhone 的隐私与安全性设置中启用开发者模式。"
udid=$(display hardwareProperties.udid)
device=$(display identifier)
echo "已发现 $(display hardwareProperties.marketingName) · iOS $(display deviceProperties.osVersionNumber)"
if [[ "${1:-}" == "--check" ]]; then
  echo "设备可用。此次只检查连接，未签名或安装。"
  exit 0
fi
signing=Config/Signing.local.xcconfig
[[ -s "$signing" ]] || fail "请先将 Config/Signing.example.xcconfig 复制为 $signing，填写你的 Team ID 和唯一的应用标识。"
setting() {
  awk -v name="$1" '$1 == name && $2 == "=" {value=$3} END {print value}' "$signing"
}
team=$(setting DEVELOPMENT_TEAM)
expected=$(setting PRODUCT_BUNDLE_IDENTIFIER)
[[ -n "$team" && "$team" != YOURTEAMID && -n "$expected" && "$expected" != com.yourname.openstone && "$expected" != org.example.openstone ]] ||
  fail "请在 $signing 填入有效的 Team ID 和唯一的应用标识。"
echo "正在通过 Xcode 构建并申请开发签名，可能需要联网。"
xcodebuild -quiet -project OpenStone.xcodeproj -scheme OpenStone -configuration Release   -destination "platform=iOS,id=$udid" -destination-timeout 45   -derivedDataPath "$scratch/DD" -allowProvisioningUpdates build ||
  fail "构建失败。请在 Xcode 的账户设置中确认原账号已登录并查看上方提示。无需删除手机上的应用。"
app="$scratch/DD/Build/Products/Release-iphoneos/OpenStone.app"
bid=$(plutil -extract CFBundleIdentifier raw -o - "$app/Info.plist")
[[ "$bid" == "$expected" ]] || fail "应用标识与本机签名配置不同，已停止安装。"
cmp -s "$app/index.html" App/index.html || fail "游戏文件校验失败，已停止安装。"
codesign --verify --strict "$app" || fail "应用签名验证失败。"
security cms -D -i "$app/embedded.mobileprovision" -o "$scratch/profile.plist" ||
  fail "无法检查开发签名的有效期。"
[[ "$(plutil -extract TeamIdentifier.0 raw -o - "$scratch/profile.plist")" == "$team" ]] ||
  fail "构建使用的开发团队与本机签名配置不同，已停止安装。"
expires=$(plutil -extract ExpirationDate raw -o - "$scratch/profile.plist")
stamp=$(TZ=UTC date -j -f "%Y-%m-%dT%H:%M:%SZ" "$expires" "+%s" 2>/dev/null || true)
if [[ -n "$stamp" ]]; then
  echo "开发签名到期时间为 $(date -r "$stamp" '+%Y-%m-%d %H:%M:%S %Z')。"
  (( stamp > $(date +%s) )) || fail "开发签名已过期。请检查 Xcode 的账户设置并重新运行。"
else
  echo "开发签名到期时间为 $expires。"
fi
echo "正在覆盖安装，不会先卸载旧版。"
xcrun devicectl device install app --timeout 480 --quiet --device "$device" "$app" ||
  fail "安装失败。请保持 iPhone 解锁，查看上方提示后重试。"
echo "OpenStone 已安装。到期后请重新运行本脚本，保留手机上的应用和存档。"
if ! xcrun devicectl device process launch --timeout 20 --quiet --device "$device" "$bid"; then
  echo "自动启动失败，请在 iPhone 主屏幕轻点「OpenStone」。如系统要求，请按 iOS 提示信任你自己的开发者账号。"
fi
