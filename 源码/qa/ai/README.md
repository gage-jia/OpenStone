# 人机复测

在「源码」目录运行，开发时使用 Node.js 24。运行游戏无需这些命令。

## 规则及行为

```sh
node assemble.cjs
node qa/strategy.cjs
node qa/tactics.cjs
node qa/brain.cjs
node qa/ai/adaptation.cjs
node qa/ai/draft.cjs
node qa/ai/guard.cjs new --strict
node qa/ai/frontier.cjs new
node qa/ai/clear-proof.cjs new 10000 --strict
node engine-sandbox.cjs
node bg/test-bots.cjs
```

guard、frontier 和 clear-proof 的 new 参数可以替换成其他版本的源码绝对路径。旧版存在已知漏解，复测旧版时可省略 --strict。判定多嘲讽斩杀时，先独立计算能穿过嘲讽的最大英雄伤害，再按游戏规则真实执行并核对赢家。

## 新旧策略换边

在新目录运行以下命令，把 OLD 和 SRC 改成各版本源码的绝对路径。旧版本使用 1.3 的本地备份。结果写在当前工作目录，同名结果会被覆盖。

```sh
export OPENSTONE_OLD_SOURCE="/OLD/源码"
SRC="/SRC/源码"
node "$SRC/qa/ai/paired.cjs" 30000 3 control same full
node "$SRC/qa/ai/report.cjs" control
node "$SRC/qa/ai/walls.cjs" guards
node "$SRC/qa/ai/paired.cjs" 22000 550 battle
node "$SRC/qa/ai/report.cjs" battle
node "$SRC/qa/ai/paired.cjs" 33000 440 both full
node "$SRC/qa/ai/report.cjs" both
node "$SRC/bg/test-bots.cjs" "$OPENSTONE_OLD_SOURCE/bg/bots.js" 240 9000
```

control 用两份旧程序校验换边结果和逐步动作。battle 使用相同牌组，只比较出牌。both 加入电脑选牌，每个职业与风格组合各打 10 次先手和 10 次后手。每局由旧版规则引擎校验执行，每个种子的两局作为一个统计单位。测试未使用个人打法数据。两次正式对照分为五个进程运行，按序号合并，复测时单进程的运行时间会不同。同牌组对照在加入新选牌表之前完成，因此两个报告中的新版引擎指纹不同。

## 离线选牌训练

使用旧版引擎做固定的快速自对弈，按生成序号每五局留一局验证。六个分片的起点依次是 0、1500、3000、4500、6000、7500，每片 1,500 局。拟合只使用程序生成的数据。游戏已内置训练结果。

```sh
for OFFSET in 0 1500 3000 4500 6000 7500
do
  node "$SRC/model/rival/selfplay.cjs" "$OPENSTONE_OLD_SOURCE" "$OFFSET" 1500 "sim-$OFFSET.jsonl"
done
node "$SRC/model/rival/fit.cjs" "$OPENSTONE_OLD_SOURCE" fitted.json sim-*.jsonl
```

如需替换分数，在源码副本上运行下列命令。第一条写入 engine.js 中的电脑选牌表，第二条重新组装 App/index.html。

```sh
node "$SRC/model/rival/install.cjs" "$SRC" fitted.json
node "$SRC/assemble.cjs"
```
