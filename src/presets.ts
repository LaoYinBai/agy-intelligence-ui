export interface PresetDemo {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  code: string;
}

export const PRESET_DEMOS: PresetDemo[] = [
  {
    id: "calculator",
    label: "交互计算器",
    title: "模型并发与成本实时测算",
    subtitle: "拖动滑块即时重算，完全贴合 Antigravity 主题变量",
    code: `root = Card([header, controls, metrics, chart, footer])
$reqPerDay = 1200
$avgTokens = 4500
$cacheHit = 70
header = Row([Title("API 吞吐与成本测算", "md"), Badge("实时联动", "info")], 2, "center", "between", true)
controls = Col([Slider($reqPerDay, 100, 10000, 100, "每日请求数"), Slider($avgTokens, 500, 20000, 500, "单次平均 Token"), Slider($cacheHit, 0, 95, 5, "缓存命中率 (%)")], 3)
totalM = $reqPerDay * $avgTokens / 1000000
effectiveM = totalM * (1 - $cacheHit / 100 * 0.75)
dailyUsd = effectiveM * 2.5
monthlyUsd = dailyUsd * 30
metrics = Grid([Card([Caption("日 Token 总量"), Title(@Format(totalM, "number", 2) + " M", "lg")], "soft"), Card([Caption("缓存折算日成本"), Title(@Format(dailyUsd, "currency", 2, "USD"), "lg")], "soft"), Card([Caption("预估月成本"), Title(@Format(monthlyUsd, "currency", 0, "USD"), "lg")], "soft")], 3, 140, 3)
series = [{name: "无缓存", cost: @Round(totalM * 2.5 * 30)}, {name: "当前命中率", cost: @Round(monthlyUsd)}, {name: "90% 命中", cost: @Round(totalM * 0.325 * 2.5 * 30)}]
chart = Chart("bar", series, "name", ["cost"])
footer = Row([Button("复制测算摘要", @CopyToClipboard("日请求 " + $reqPerDay + "，单次 " + $avgTokens + " tokens，缓存命中 " + $cacheHit + "%，预估月成本 $" + @Round(monthlyUsd)), "outline", null, "sm", "copy"), Button("按此配置生成架构建议", @SendToChat("按当前测算参数（日请求 " + $reqPerDay + "，单次 " + $avgTokens + " tokens，缓存命中率 " + $cacheHit + "%）给出架构与降本建议"), "solid", "primary", "sm")], 2, "center", "end", true)`,
  },
  {
    id: "compare",
    label: "方案对比",
    title: "技术选型交互对比卡片",
    subtitle: "切换筛选维度，快速权衡架构方案",
    code: `root = Col([head, cards, table])
$focus = "全部"
head = Row([Title("前端打包与运行方案对比", "md"), SegmentedControl($focus, ["全部", "轻量", "生态"])], 2, "center", "between", true)
allItems = [{name: "Vite + Singlefile", tag: "轻量", coldMs: 120, bundleKB: 180, note: "零外网依赖，单 HTML 直接嵌 MCP App"}, {name: "esbuild 原生打包", tag: "轻量", coldMs: 35, bundleKB: 95, note: "极致编译速度，适合纯脚本与服务端"}, {name: "Next.js App Router", tag: "生态", coldMs: 850, bundleKB: 420, note: "全栈 SSR 强，但独立插件体量偏重"}]
filtered = $focus == "全部" ? allItems : @Filter(allItems, "tag", "==", $focus)
cards = Grid(@Each(filtered, "x", Card([Row([Title(x.name, "sm"), Badge(x.tag, "info")], 2, "center", "between"), Text(x.note, "sm", "muted"), Row([Badge("冷启 " + x.coldMs + "ms", "success"), Badge(x.bundleKB + " KB")], 2, null, null, true)], "soft")), 3, 180, 3)
table = Table(["方案", "分类", "冷启动 (ms)", "产物体积 (KB)"], @Each(filtered, "x", [x.name, x.tag, x.coldMs + "", x.bundleKB + ""]))`,
  },
  {
    id: "checklist",
    label: "交互清单",
    title: "发布前交互式检查清单",
    subtitle: "勾选完成项，自动统计进度并支持一键复制报告",
    code: `root = Card([top, bar, list, actions])
$done = ["依赖锁定", "主题变量对齐"]
tasks = ["依赖锁定", "主题变量对齐", "离线单文件构建", "MCP 握手自检", "深浅色切换验证"]
pct = @Round(@Count($done) * 100 / @Count(tasks))
top = Row([Title("插件发布自检清单", "md"), Badge(pct + "% (" + @Count($done) + "/" + @Count(tasks) + ")", pct == 100 ? "success" : "warning")], 2, "center", "between", true)
bar = Text(pct == 100 ? "全部检查项已完成，可以发布！" : "点击下方条目切换完成状态：", "sm", "muted")
list = Col(@Each(tasks, "t", Pressable([Row([Icon(@Includes($done, t) ? "check-circle" : "circle", "sm"), Text(t, "sm", null, null, false, @Includes($done, t))], 2)], @Set($done, @Toggle($done, t)), @Includes($done, t), 2)), 2)
actions = Row([Button("复制当前进度", @CopyToClipboard("已完成 (" + @Count($done) + "/" + @Count(tasks) + "): " + @Join($done, "、")), "outline", null, "sm", "copy"), Button("全部重置", @Set($done, []), "ghost", null, "sm")], 2, "center", "end", true)`,
  },
];
