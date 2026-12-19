# ARCH · M0 冻结接口（改动必须同步本文件）

工程：`/root/workspace/tactical`（Godot 4.8，GDScript，横屏 1280×720，GL Compatibility，纹理过滤 Nearest）
目标 M0：**一张手绘 8×8 室内图 + 4 个己方单位 + 自动瞄准自动开火 + 敌人 AI + 视野掩体 + 暂停下令 + 胜负 + 打击感雏形 + 局域网 2 人联机（主机权威）**

---

## 1. 目录与归属（谁写哪里，别越界）

```
tactical/
  docs/ARCH.md            Lead（冻结接口）
  project.godot           Lead
  scenes/                 Lead（Main.tscn / Battle.tscn 骨架）
  scripts/core/           Lead     模拟层（纯逻辑，可 headless 跑，不引用任何渲染节点）
    input_frame.gd        Lead     InputFrame（唯一的"操作"数据结构）
    input_source.gd       Lead     InputSource 基类 + 本地/AI/远程 三种实现入口
    weapons.gd            Lead     武器数据表
    level.gd              Lead     地图数据模型 + 读 levels/*.json
    unit.gd               Lead     单位状态与行为
    sim.gd                Lead     tick、命中判定、事件产生
    events.gd             Lead     事件名与字段常量（视图/音频/网络共用）
  scripts/net/            net-lan   主机权威联机（ENet）
  scripts/view/           view-fx   渲染 / HUD / 特效 / 音频
  scripts/data/           art-assets 武器与关卡数据（JSON 之外的 .gd 表）
  levels/*.json           art-assets 手绘关卡数据
  assets/{tiles,units,fx,ui}/  art-assets 占位素材（PNG）
  tests/                  verify     headless 测试
```

## 2. 数据流（单向，别绕）

```
输入源(玩家/AI/远程) --InputFrame--> Sim.apply_input()
Sim.tick(0.1s 固定步长) --> 修改内部状态
                        --> 产出 events: Array[Dictionary]（本 tick 发生的事）
                        --> 产出 snapshot: Dictionary（渲染用，只读）
view / audio / net 只读 snapshot + events，**绝不回写 sim**
```

- 固定步长 **10 Hz**（`Sim.TICK = 0.1`）；渲染帧对位置做插值（view 负责）
- **输入由谁取**：`Sim.tick()` 自己 poll 每个单位的 `input_source`（每 tick 一次），所以
  - 本地玩家：视图每帧 `LocalInput.set_frame(f)`，sim 到点取走
  - 远程玩家：网络层只把收到的帧 `RemoteInput.push(dict)`，**不要再 poll**（poll 会消费掉帧）
  - 测试/脚本：用 `Sim.apply_input(unit_id, frame)` 直接塞
  - 宿主可先问 `Sim.polls_input_sources()`（返回 true）决定要不要自己取帧
- sim 不引用 `Node`/`Node2D`/`Sprite` 等；只吃数据、吐数据 → 所以能 headless 单测
- 随机数只用 `Sim.rng`（`RandomNumberGenerator`，seed 由 host 决定并同步）→ 联机一致
- **脚本类加载**：`class_name` 注册的是全局脚本类，**不是 ClassDB 类**。动态探测要用
  `ResourceLoader.exists("res://scripts/core/ai_input.gd")` + `load(path).new()`；
  `ClassDB.class_exists("AIInputSource")` 会返回 false，别用它。

## 3. 冻结的类与签名

### 3.1 InputFrame（`scripts/core/input_frame.gd`）
```gdscript
class_name InputFrame

var move_dir: Vector2 = Vector2.ZERO   # 归一化方向，长度 0..1
var aim_at: Vector2 = Vector2.INF      # 世界坐标；INF = 用自动瞄准
var force_target: int = -1             # 手动指定的目标 unit_id，-1 = 自动
var fire: bool = true                  # 是否允许开火（false = 停火）
var reload: bool = false               # 本 tick 请求换弹
var use_slot: int = -1                 # 用第几个道具，-1 = 不用
var stance: int = 0                    # 0 站 1 蹲（蹲：更准更慢）

func duplicate_frame() -> InputFrame
static func idle() -> InputFrame
```

### 3.2 InputSource（`scripts/core/input_source.gd`）
```gdscript
class_name InputSource
# 子类：InputSource.LocalInput / InputSource.RemoteInput / AIInputSource
func poll(unit: Unit, sim: Sim) -> InputFrame:   # 每 tick 调一次
	return InputFrame.new()
func is_human() -> bool: return false
func label() -> String: return "AI"
```
**这是"AI 补位 / 人满全真人"的关键**：单位槽只持有一个 InputSource，换实现类即可热切换。

### 3.3 Unit（`scripts/core/unit.gd`）
```gdscript
class_name Unit

enum Team { FRIEND, ENEMY }
enum State { IDLE, MOVE, FIRE, RELOAD, DOWN, DEAD }

var id: int
var team: int
var pos: Vector2            # 世界坐标（单位=像素；1 格 = LEVEL.TILE 像素）
var vel: Vector2
var hp: float
var max_hp: float
var armor: float            # 固定减伤
var state: int
var weapon: Dictionary      # 见 weapons.gd
var ammo: int
var mag: int
var reload_left: float
var fire_cd: float
var target_id: int          # 当前锁定的敌人 id，-1 = 无
var los: bool               # 本 tick 是否看得见 target
var downed: bool            # 倒地可被拖拽（反恐经典）
var input_source: InputSource
var is_player: bool         # 是否是"玩家槽"（联机时由 remote input 驱动）
```

### 3.4 Level（`scripts/core/level.gd`）
```gdscript
class_name Level

const TILE := 32                      # 一格 32 像素（2026-12-19 升级）
const W := 24
const H := 16                         # 默认 24×16 格 = 横屏一屏（384×256 像素，放大 3 倍）

enum Cell { FLOOR, WALL, DOOR, COVER_FULL, COVER_HALF, GOAL }

var cells: PackedByteArray            # W*H
var spawns_friend: Array[Vector2]     # 格坐标
var spawns_enemy: Array[Vector2]
var goals: Array[Vector2]
var name: String

func at(cx: int, cy: int) -> int
func blocks_sight(cx: int, cy: int) -> bool       # WALL / COVER_FULL / 关着的 DOOR
func blocks_move(cx: int, cy: int) -> bool
func has_los(a: Vector2, b: Vector2) -> bool      # 世界坐标，Bresenham 走格子
func find_path(a: Vector2, b: Vector2) -> Array[Vector2]   # A*，格坐标
static func load_from_json(path: String) -> Level
```

关卡 JSON 格式（`levels/*.json`，固定关卡与随机生成器**共用**）：
```json
{
  "name": "训练关 · 仓库",
  "w": 24, "h": 16,
  "rows": ["########################", "###....##....###########"],
  "legend": { "#": "WALL", ".": "FLOOR", "D": "DOOR", "C": "COVER_FULL", "c": "COVER_HALF", "G": "GOAL" },
  "spawns_friend": [[2, 13], [2, 14], [3, 13], [3, 14]],
  "spawns_enemy": [[20, 3], [21, 5], [19, 7]],
  "brief": "清剿仓库，敌人 3 名。"
}
```

### 3.5 Weapons（`scripts/core/weapons.gd`）
```gdscript
class_name Weapons

# 一把枪 = 一行数据。加枪只加行，不写代码。
const TABLE := {
  "rifle":   { "name": "突击步枪", "dmg": 26.0, "rpm": 600.0, "mag": 30, "reload": 2.2,
               "range_tiles": 8.0, "spread": 0.05, "auto": true,  "overlay": "rifle" },
  "smg":     { "name": "冲锋枪",   "dmg": 18.0, "rpm": 900.0, "mag": 32, "reload": 1.8,
               "range_tiles": 5.0, "spread": 0.10, "auto": true,  "overlay": "smg" },
  "shotgun": { "name": "霰弹枪",   "dmg": 14.0, "pellets": 6, "rpm": 70.0, "mag": 6, "reload": 3.0,
               "range_tiles": 3.0, "spread": 0.28, "auto": false, "overlay": "shotgun" },
  "dmr":     { "name": "精确射手步枪", "dmg": 55.0, "rpm": 120.0, "mag": 10, "reload": 2.6,
               "range_tiles": 14.0, "spread": 0.01, "auto": false, "overlay": "dmr" },
  "pistol":  { "name": "手枪",     "dmg": 20.0, "rpm": 300.0, "mag": 15, "reload": 1.6,
               "range_tiles": 6.0, "spread": 0.06, "auto": false, "overlay": "pistol" },
}
static func get_weapon(id: String) -> Dictionary
```

### 3.6 Sim（`scripts/core/sim.gd`）
```gdscript
class_name Sim

const TICK := 0.1
var level: Level
var units: Dictionary            # id -> Unit
var rng: RandomNumberGenerator
var t: float
var events: Array[Dictionary]    # 每 tick 清空重填

func setup(level: Level, friend_specs: Array, enemy_specs: Array, seed: int) -> void
func apply_input(unit_id: int, frame: InputFrame) -> void
func tick() -> void              # 推进一个 TICK，填 events
func snapshot() -> Dictionary    # 渲染用只读快照
func alive(team: int) -> int
func outcome() -> int            # 0 进行中 1 己方胜 2 己方负
func raycast_shot(from: Vector2, to: Vector2) -> Dictionary   # {hit: bool, pos: Vector2, unit_id: int}
```

### 3.7 events（`scripts/core/events.gd`，事件名固定）
| name | 字段 |
|---|---|
| `shot` | unit_id, from, to, weapon, hit |
| `hit` | unit_id, by_id, dmg, pos, killed |
| `reload_start` / `reload_end` | unit_id |
| `unit_down` / `unit_dead` | unit_id |
| `footstep` | unit_id, pos |
| `door_open` | cx, cy |
| `outcome` | result |

## 4. 联机（net-lan，主机权威）

- Godot `ENetMultiplayerPeer`；host 跑 `Sim`，客户端只发 `InputFrame`、收 `snapshot`+`events`
- 消息（用 `@rpc("any_peer")`）：
  - `c2s_input(unit_id: int, frame: Dictionary)` — 客户端把自己的操作发上来（每 tick 或变化时）
  - `s2c_snapshot(t: int, snap: Dictionary)` — 10 Hz 全量快照（M0 规模小，够用）
  - `s2c_events(events: Array)` — 立刻转发事件给视图/音频
  - `c2s_ready(unit_id: int)` / `s2c_assign(unit_id: int, roster: Array)` — 玩家槽分配
  - RPC 权限：c2s 用 `any_peer`，s2c 用 `authority`（客户端发不出 s2c）
  - **节点路径必须一致**：RPC 按「相对路径 + 方法名」解析，host 与 client 的 NetRoot 必须挂在同一路径（本项目是 `/root/Main/NetRoot`）
  - `disconnect_peer(id, now=true)` 时 ENet **不会**回 `peer_disconnected`，所以踢人要先换回 AI 再断链
  - `s2c_outcome(result: int)`
  - 已实现：`scripts/net/{net_proto,net_host,net_client,lan_discover}.gd`，自测 `tests/net_selftest.gd`（34 项）
- **玩家槽模型**：`Sim.setup()` 收到 `roster` = 每个己方单位槽是 `"local" | "remote:peer_id" | "ai"`；人数不满 → ai，满 → 换成 remote。掉线 → 换回 ai（这不许省）
- 直连局域网：host 显示自己的 IP；client 输 IP 或自动搜索（UDP 广播可选）
- M0 只做**同队 2 人**（分队 PvP 后面再说）

## 5. 视图/特效/音频（view-fx）

- 渲染：1 格 = **32 像素**（`Level.TILE`），整数倍缩放（建议 2×：一屏约 20×11 格）
- 必做特效（打击感雏形）：命中停顿 40–60ms、震屏、枪口闪光、抛壳、命中火花、血雾、弹孔
- 音频：**M0 用程序合成**（`AudioStreamGenerator` 生成枪声：噪声爆发 + 低通 + 衰减），分远近两层 + 音高随机化 ±8%；不下载外部音效（网络不稳），素材换成 CC0 之后再说
- HUD：底部左右单位卡、顶部目标/规则提示、当前锁定敌人细线、停火开关、暂停下令面板
- 颜色随场景：`CanvasModulate` 按关卡 `ambient` 字段（室内暖黄 / 楼道冷白 / 地下青绿）

## 6. M0 数值

血 100（护甲另算固定减伤 0/10/20），单发伤害见武器表，移速 3.2 格/秒，视野 10 格，己方 4 人 vs 敌人 3 人。

## 7. 验收（M0 完成的标准，verify 负责独立验证）

1. `godot --headless --path . --script tests/test_sim.gd` 全过：无渲染依赖、10 tick 确定性（同 seed 同结果）、LOS/寻路/命中/换弹/胜负
2. `godot --headless --path . --export-debug "Android" build/android/tactical-debug.apk` 成功且签名可验
3. 手机上：横屏能玩完一局（有人工截图或录屏证据）
4. 局域网 2 人：host + client 各控一个单位，AI 补位、掉线回 AI 有日志证据
5. 打击感四件套在实机可见：命中停顿、震屏、枪口闪光、远近音效

---

## 14. 场景物件与互动（M1）

### 14.1 关卡格式 v2（`levels/*.json`）
```json
{
  "name": "白宫 · 宴会厅", "theme": "whitehouse", "ambient": "hall_warm",
  "w": 48, "h": 32,
  "tiles": ["....#....", "..D...W.."],
  "props": [
    { "type": "long_table", "cell": [10, 8], "state": "closed" },
    { "type": "curtain",    "cell": [14, 4], "state": "open" }
  ],
  "spawns_friend": [[3, 28]], "spawns_enemy": [[40, 4]], "goals": [[44, 16]]
}
```
- `tiles` 字符：`.` 地板 `#` 墙 `D` 门 `W` 窗 `G` 目标点
- 地板渲染变体从 `assets/scene/<theme>/theme.json` 的 `floor_variants` 轮换
- **随机生成先不做**；固定图手工摆（用户已确认）

### 14.2 物件定义（`assets/scene/<theme>/theme.json` 每个 prop）
```json
{ "id": "door", "size": [16,16], "cover": "full", "blocks_sight": true,
  "states": { "closed": "prop_door.png", "open": "prop_door_open.png", "broken": "prop_door_broken.png" },
  "interact": ["open", "close", "breach"],
  "interact_time": { "open": 0.6, "breach": 1.6 },
  "hp": 120, "loot": [] }
```
字段：`states` 每个状态一张图；`interact` 可做的动作；`interact_time` 各动作耗时（秒）；
`cover`/`blocks_sight` 是**默认值**，可被状态覆盖：`state_overrides: { "open": { "cover": "none", "blocks_sight": false } }`；
`hp`（可破坏物为整数，没有就是不可破坏）；`loot`（可搜刮出的物品 id）。

### 14.3 互动动作（M1 范围）
| 动作 | 对象 | 效果 |
|---|---|---|
| `open` / `close` | 门、窗帘 | 改状态；门开着不再挡视线/掩体，窗帘拉上挡视线 |
| `breach` | 门 | 需霰弹枪/炸药；耗时 → 状态 `broken`，产生巨响事件（惊动敌人） |
| `break` | 窗 | 玻璃碎 → 状态 `broken`，之后可穿射、可翻越 |
| `search` | 柜子/抽屉/床/桌/尸体 | 耗时 → 产出 `loot`（弹药/医疗/情报），有事件 |
| `explode` | 油桶/气瓶 | 被击中 → 半径内伤害 + 燃烧地面 |
| `toggle` | 灯/电闸 | 改状态 → 影响该区域光照与敌人视野 |
| `use` | 医疗箱 | 治疗使用者 |

### 14.4 数据结构（core）
```gdscript
class_name Prop
var id: int
var type: String
var cell: Vector2i
var size: Vector2i
var state: String
var cover: String          # none/half/full（随状态）
var blocks_sight: bool
var hp: int                # -1 = 不可破坏
var interact: PackedStringArray
class_name PropSystem        # 放在 scripts/core/props.gd
func setup(level) -> void
func can_interact(unit, prop, action) -> bool
func start_interact(unit, prop, action) -> void     # 扣时间，完成时改状态 + 发事件
func tick(dt) -> void
func cover_at(cell) -> float
func blocks_sight(cell) -> bool                     # 供 Level.has_los 用
```
- 事件新增：`prop_open` / `prop_break` / `prop_explode` / `search_done` / `light_toggle`（字段：`prop_id`, `state`, `pos`, `by_id`）
- `InputFrame` 增加 `interact_target: int = -1`（-1 不互动；填 prop id）+ `interact_action: String`（空 = 由系统按距离/朝向选默认动作）
- **寻路与视线都要走 PropSystem**：`Level.blocks_sight/blocks_move` 改成查询 `PropSystem`（门关着挡，开着的门可通行）

---

## 15. 美术规格（已冻结 · 2026-12-19）

### 15.1 单位（`assets/units/`）
- 单帧 **32×48**，锚点 **底边中点**：`Rect2(pos.x - 16, pos.y - 42, 32, 48)`
- 网格表：**行 = 方向（0=S 1=N 2=E 3=W），列 = 帧**（idle 2 / walk 6 / fire 3）
- **分层叠加**，绘制顺序 `pack → body → vest → head → weapon`：
  - `body_<底子>_<state>.png`（底子不带武器、不穿背心）：`operator` / `terror` / `suit`
  - `gear_head_<型>_<state>.png`：`helmet` `helmet_nvg` `helmet_cover` `cap` `bandana` `beret` `visor` `hood`
  - `gear_vest_<型>_<state>.png`：`plate` `chestrig` `heavy` `bomb` `suit_vest`
  - `gear_pack_<型>_<state>.png`：`assault` `medic`
  - `weapon_<型>_<state>.png`：`rifle` `ak` `smg` `dmr` `shotgun` `pistol`
- `roster.json`：兵种 = 各图层组合；`corpse_<兵种>.png`：尸体（躺倒 + 血泊）
- 单位在快照里带 **`sprite`** 字段 = roster.json 的键；视图据此查组合

### 15.2 场景（`assets/scene/`，32×32 图块）
- 主题：`hospital` `ship` `whitehouse` `warehouse` `office`
- 图块 **32×32**：`floor_a/b/c`（可无缝平铺）、`wall` `wall_top` `door` `window`
- 物件 `prop_<名>_<状态>.png`，尺寸 32×32 / 64×32 / 64×64（32 的整数倍），登记在 `<theme>/theme.json`（`size` 是**像素**）
- 形态定义（尺寸/掩体/挡视线/可做动作/耗时/状态图/掉落）见 **第 14.2 节**
- 总计 158 张；38 个可互动物件各带「默认态 → 互动后」两版

### 15.3 其它
- 血迹/弹孔：`assets/fx/{blood_big,blood_splat,blood_trail,blood_drops,bullet_hole}.png`（16×16）
- 枪口火光/抛壳/火花/血雾：`assets/fx/{muzzle_flash_0..2,casing,spark,smoke}.png`

---

## 16. 尺寸基线（2026-12-19 最终）

| 项 | 尺寸 | 说明 |
|---|---|---|
| 地砖 | **32×32** | `Level.TILE = 32`；射程/速度/视野全部按"格"算，不受像素尺寸影响 |
| 单位 | **32×48** | 约 1×1.5 格；锚点底边中点 |
| 小物件 | 32×32 | |
| 横向大件 | 64×32 | 病床、长餐桌、沙发、货架 |
| 大件 | 64×64 | 地毯、集装箱、吊灯 |
| 渲染缩放 | **2×**（整数） | 1280×720 一屏约 20×11 格 |
| 血迹/弹孔 | 16×16 | 贴地用，可 2× 放大 |

---

## 17. 房间制关卡与墙体自动拼接（M1 核心）

用户要求：像战术小队那样**一间一间清房**；墙壁美术要**单独做一套**、能自动拼接。

### 17.1 关卡加"房间"（`levels/*.json`）
```json
{
  "name": "医院 · 住院部", "theme": "hospital", "ambient": "hospital_cool",
  "w": 48, "h": 32,
  "tiles": ["....#....", "..D...W.."],
  "rooms": [
    { "id": "triage",   "name": "分诊大厅", "rect": [1, 1, 12, 8] },
    { "id": "ward_a",   "name": "病房 A",   "rect": [15, 1, 10, 6] }
  ],
  "doors": [ { "cell": [13, 4], "between": ["triage", "ward_a"], "kind": "door" } ],
  "props": [ ... ]
}
```
- `rooms` 是一片矩形区域（格坐标 `[x, y, w, h]`），**房间之间只能通过门连通**，这是"清房"玩法的基础
- `doors` 显式声明门属于哪两个房间（供 AI、UI、清房判定用）

### 17.2 清房判定（core）
```gdscript
class_name RoomTracker            # scripts/core/rooms.gd
var rooms: Dictionary             # id -> { name, rect, door_cells, enemy_total, enemy_left, cleared }
func setup(level, units) -> void
func tick() -> void                # 敌方单位进房/死亡时更新 enemy_left
func room_at(cell) -> String
func cleared_count() -> int
func snapshot() -> Array           # [{ id, name, rect, enemy_total, enemy_left, cleared, discovered }]
```
事件：`room_discovered`（我方单位首次进入） / `room_cleared`（该房敌人清空，字段 `room_id`、`name`）。UI 用它显示"分诊大厅 · 已清空"。

### 17.3 墙体：自动拼接（autotile）
墙不再是一张 `wall.png`，而是按**四邻接位掩码**选图（N=1 E=2 S=4 W=8，掩码 0..15）：

| 文件 | 数量 | 说明 |
|---|---|---|
| `wall_<mask>.png` | 16 | 墙**顶面**（俯视看到的墙背），按掩码拼接，拐角/T 字/十字/端点各不同 |
| `wallface_<mask>.png` | 16 | 墙**立面**：当该格南侧（下方）是地板时，画出可见的墙面（含踢脚、腰线、材质） |
| `walltrim.png` | 1 | 单独一段踢脚（可叠加） |
| `doorframe_h.png` / `doorframe_v.png` | 2 | 门框（横墙/竖墙） |
| `windowframe_h.png` | 1 | 窗框 |
| `wall_decal_<n>.png` | 6–8 | 墙面装饰：海报/指示牌/管道/通风口/破损/消防栓/挂钟/电箱 |

渲染规则（view 负责）：
1. 先算每格掩码 `mask = (上是否墙) | (右<<1) | (下<<2) | (左<<3)`
2. 画 `wall_<mask>`；若下方是地板，再叠 `wallface_<mask>`
3. 半高掩体、门、窗各自有独立图，不参与这套掩码
4. 装饰按关卡里的 `wall_decals`（可选）摆，或按坐标哈希确定性分布

### 17.4 场景继续丰富（art）
除墙体系外，每主题再补：**房间类型装饰**（病房/手术室/办公室/病房走廊、宴会厅/会客厅/安保室、货架区/装卸区/控制室、船舱/机舱/驾驶室、工位/会议室/前台），以及**地面分区**（不同房间用不同地面变体，一眼看出功能不同）。

---

## 19. 视角最终决定：**纯俯视**（2026-12-19）

用户决定：**放弃斜俯视 3/4（星露谷那种），全部改纯俯视**（《破门而入》那种平面图视角）。

- 人物：用 `assets/units_top/`（**64×64 单帧、8 方向**、分层 pack→body→vest→head→weapon、idle 2 / walk 6 / fire 3）
- 场景：只画**墙顶面**（`wall_<mask>`），**不画墙立面**（`wallface_*` 仅备用）
- 相机：俯瞰（整层）为默认；跟随模式保留可选
- **废弃**：`assets/units/`（64×96 斜俯视那套）与 `/tmp/parts` 的 3/4 分件原图，不再出图

### 19.1 俯视人物"分件做"
人物 / 头盔 / 防弹衣 / 弹挂 / 背包 / 枪械 **一件一张图**（纯绿幕、单件居中）→ 抠图 → 按插槽对齐 → 共享色板限色 → 1px 描边 → 按 draw_order 组装。
- 8 方向：主方向 S/E/N/W 各出图；斜向 SE/NE/NW/SW 由相邻主方向合成（不重复出图）
- **装备数量**（用户要求）：头盔 ≥6、背心/弹挂 ≥6、背包 ≥4、枪械 ≥8，另加护膝、夜视架、面罩、臂章、水壶、手雷袋等小件

---

## 20. 多层地图（1F/2F）· 楼梯直切，零过渡动画

用户明确要求：**仿《战术小队》/《严阵以待》那种多层建筑；1 楼与 2 楼靠楼梯衔接；切层不要任何过渡动画**（不要淡入淡出、不要滑动、不要像星露谷进屋那种缓冲）——**就是两张图直接贴在一起，人在 1F 就在 1F 显示，走到楼梯格就直接换成 2F 那张图**。

### 20.1 关卡格式（多层）
```json
{
  "name": "医院 · 住院部（两层）", "theme": "hospital",
  "floors": [
    { "id": "f1", "name": "1F", "w": 40, "h": 24, "rows": [...], "rooms": [...], "props": [...], "spawns_friend": [...], "spawns_enemy": [...] },
    { "id": "f2", "name": "2F", "w": 40, "h": 24, "rows": [...], "rooms": [...], "props": [...] }
  ],
  "stairs": [
    { "cell": [30, 20], "from": "f1", "to": "f2", "to_cell": [30, 6], "kind": "up" },
    { "cell": [30, 6],  "from": "f2", "to": "f1", "to_cell": [30, 20], "kind": "down" }
  ]
}
```
- 每层各自有 `rows/rooms/props/spawns`；**世界坐标不共用**（渲染只画当前层）
- `stairs` 是双向的（上下各一条），`to_cell` 是到达层的落点

### 20.2 切层规则（**零过渡**）
1. 单位踩到 `stairs[].cell` 且**明确朝那个方向移动** → **同 tick 立即**把该单位的 `floor` 设为 `to`、位置设为 `to_cell`
2. **视图只渲染"当前观察层"**（`view_floor`）：小队的观察层 = 选中队员所在层；切层时**同一帧直接换图上屏**，**禁止任何淡入/滑动/缓动**
3. 相机位置**不做补间**：切层后瞬间对准新层里的该单位（或保持整数格对齐后立即对齐）
4. 其它层的一切（敌人、物件状态、门开关）**照常模拟**，只是不渲染（可在小地图/CCTV 面板给"另一层"的信息，可选）
5. 事件：`floor_changed`（字段 `unit_id, from, to, cell`），视图与 UI 只听这个事件，不做动画

### 20.3 渲染约定
- 每层独立画一层地形（TileMapLayer/自绘）+ 装饰层 + 物件层 + 单位层；**只画 `view_floor`**
- 楼梯格本身画一张 `stair_tile`（每主题一张）；楼上落点画 `stair_landing`
- **禁**：任何 tween / modulate 渐变 / 相机平滑 / 音效延迟；切层时允许一声短"靴子落地"音效（可选）

### 20.4 验收
- 无头自测：单位走上楼梯 → 断言 `floor` 已切、位置 == `to_cell`、**同 tick 完成**（无任何 tick 处于"过渡中"状态）
- 真截图：1F 与 2F 各一张，切层前后对比（同一位置、画面**直接**变层，无中间帧）

---

## 21. 血迹改为**程序化随机生成**（用户要求）

用户明确：**血迹不要事先画好贴上去，要在游戏里按事件随机生成**。所以：
- 美术侧**只保留 1–2 张"基底血"贴图**（可选的污点纹理、1 张圆形软边血泊底）作兜底；**不再提供一堆固定血迹 decal**
- 游戏侧实现一个**确定性程序化血迹生成器**（与 10Hz 确定性模拟一致：同种子同事件 → 同一片血迹）

### 21.1 生成规则
输入：`pos`（中弹/倒地位置）、`dir`（弹道或倒地方向）、`amount`（伤害量 → 血量）、`tick`、`unit_id`
1. **种子**：`seed = hash(world_seed, unit_id, tick, floor(pos))` → 用同一个 PRNG（线性同余或 xorshift）保证复现
2. **主血泊**：以 `pos` 为中心，半径 `r = 3 + 5*clamp(amount)` 像素；用 2–3 段**不规则凸多边形/元球**叠加（半径带噪声抖动），底色 `#4e0d0d`，中层 `#7a1414`，高光几点 `#9c2222`
3. **溅射**：沿 `dir` 的前向扇形撒 `n = 6 + 12*amount` 个 1–3px 血点，距离按 `r*rnd()`，越远越小越稀
4. **拖行痕**（尸体被拖动 / 伤员爬行）：沿移动路径每 4 像素盖一个 3–6px 椭圆，并按速度调宽度
5. **动脉喷溅**（致死一击）：沿 `dir` 加一条**细长喷流**（长度 8–16px，尾端散点）
6. **叠加与封顶**：同一格最多保留 N 层（例如 6 张），超出**合并/淡化最早的**；整层在 **Decal 层**绘制（地板之上、单位之下），**不写进地形**
7. **性能**：血迹贴图**合成进 1–2 张可复用的 RenderTexture（按楼层分区图集，1024×1024 一块）**，不要每滴血一个 Sprite

### 21.2 验收
- 无头自测：同种子跑两次 → **血迹像素逐点一致**；不同 `dir` → 溅射扇形朝向正确；`amount` 越大半径/点数越大
- 真截图：一局打完的地面（血迹自然、不重复、不机械）——**肉眼不能看出是"贴图盖上去的"**
