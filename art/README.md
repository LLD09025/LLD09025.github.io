# 反恐战术游戏 · 美术包（手机端产出）

- 反恐美术包.zip —— 解压后：scene/（5 主题图块与物件，含 Godot .tres + atlas + frames）、units/（人物 32 变体 8 方向 + manifest + .tres）、fx/（爆炸/枪口火光/尘土 + 阴影）、review/（验收图）、README.md（用法）
- 规格：俯视；地砖/墙 64×64；人物 32×32；物件 64/128 的整数倍；全部原创、pixelbolt 本机确定性渲染（零出图 API 成本）
- 交接要点：图块优先 load `*.tileset.tres`；墙掩码 N=1 E=2 S=4 W=8；人物按 manifest 的 8 方向选行；物件底边对齐
