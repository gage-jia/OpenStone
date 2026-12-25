// OpenStone · 招募阶段。事件只引用实例或 uid，选择队列可随存档恢复。
globalThis.BGRecruit=(()=>{
'use strict';
// Index by the supplied stable card ID. Numbers below are local rule numbers,
// independent of the catalogue's load order and shared with the gold variant.
const keys=[
  'BGS_004', // 0 愤怒编织者
  'BGS_119', // 1 爆裂飓风
  'BG20_100', // 2 剃刀沼泽地卜师
  'BG25_001', // 3 复活的骑兵
  'BG25_013', // 4 腐皮豺狼人
  'BG_CFM_315', // 5 雄斑虎
  'BG26_146', // 6 催眠机器人
  'BG26_800', // 7 魔刃豹
  'BG28_300', // 8 无害的骨颅
  'BGDUO_114', // 9 过路旅客
  'BG28_590', // 10 翡翠始祖雏龙
  'BG29_611', // 11 拔线机
  'BG31_149', // 12 气泡枪手
  'BG31_815', // 13 沙丘土著
  'BG31_330', // 14 厄运先知
  'BG32_236', // 15 夺金健将
  'BG32_330', // 16 好斗的斥候
  'BG33_886', // 17 獠牙露营者
  'BG35_814', // 18 血色幸存飞龙
  'BG36_098', // 19 虚悯者
  'BG36_110', // 20 欢悦
  'BG37_400', // 21 聚集的奴隶主
  'BG37_238', // 22 廉价船员
  'BGS_115', // 23 商贩元素
  'BG20_101', // 24 路霸野猪人
  'BG19_010', // 25 下水道老鼠
  'BG21_015', // 26 泰蕾苟萨
  'BG22_202', // 27 塔德
  'BG25_011', // 28 死亡群居蛛魔
  'BG25_022', // 29 血色骷髅
  'BG_BOT_911', // 30 吵吵模组
  'BG24_715', // 31 耐心的侦查员
  'BG26_159', // 32 暗膘爵士乐手
  'BG26_805', // 33 哼鸣蜂鸟
  'BG26_963', // 34 电音合成师
  'BG26_174', // 35 灵魂回溯者
  'BGDUO_100', // 36 远行者周卓
  'BGDUO_104', // 37 热心的沙龙酒保
  'BGDUO_111', // 38 大方的地卜师
  'BG_TTN_401', // 39 星元自动机
  'BG29_300', // 40 巨饿冬鳍鱼人
  'BG30_103', // 41 旅游大奖得主
  'BG31_177', // 42 机械侏儒解译者
  'BG31_816', // 43 火焰投球手
  'BGDUO31_201', // 44 聚积风暴
  'BG31_818', // 45 冰雪投球手
  'BG32_860', // 46 浅鳍秘法师
  'BG35_150', // 47 实验室助理
  'BG35_432', // 48 刺背恶霸
  'BG36_099', // 49 蚀脑怪
  'BG36_100', // 50 游荡摧心怪
  'BG36_520', // 51 锈水爆破手
  'BG36_116', // 52 孢林卵怪
  'BG36_354', // 53 迷诱咒术师
  'BG37_001', // 54 着魔的工匠
  'BG37_005', // 55 强韧地狱犬
  'BG37_009', // 56 未来的斗士
  'BG37_031', // 57 恶意砍价者
  'BG37_041', // 58 巡逻石像鬼
  'BG37_325', // 59 年轻的穆克拉
  'BG37_314', // 60 豪壮的火炮手
  'BGS_071', // 61 偏折机器人
  'BGS_126', // 62 野火元素
  'BGS_131', // 63 致命的孢子
  'BG24_500', // 64 琥珀卫士
  'BG25_010', // 65 断手被遗忘者
  'BG25_032', // 66 佩吉·斯特迪伯
  'BG26_147', // 67 手风琴机器人
  'BG26_160', // 68 刺头吹笛人
  'BG26_524', // 69 舞蹈王子玛克扎尔
  'BG27_000', // 70 钢铁场地管理员
  'BG27_005', // 71 时空船长钩尾
  'BGDUO_107', // 72 护雏的龙希尔
  'BG28_303', // 73 变装盗墓贼
  'BG28_582', // 74 重伤的强盗
  'BGDUO_115', // 75 跳跳娃娃
  'BGDUO_117', // 76 滩涂跳跳鱼
  'BGDUO_118', // 77 打劫共犯
  'BGDUO_119', // 78 兽人指挥
  'BG27_084', // 79 机变甲虫
  'BG27_556', // 80 凶饿的觅食者
  'BG28_309', // 81 木乃伊工匠
  'BG_DEEP_015', // 82 义肢假手
  'BG30_123', // 83 无畏的食客
  'BG31_300', // 84 混响幼龙
  'BGDUO31_207', // 85 摩托水手
  'BG32_235', // 86 冲浪的希尔梵
  'BG32_172', // 87 自动装配机
  'BG32_237', // 88 新锐植物学家
  'BG32_336', // 89 戈姆蛴食客
  'BG33_924', // 90 蓝色雏龙
  'BGDUO33_140', // 91 底栖饲育者
  'BG34_856', // 92 幼体水波
  'BG36_311', // 93 深渊使者
  'BG36_521', // 94 铐住的哗变者
  'BG36_730', // 95 受困的钟舌恶魔
  'BG36_763', // 96 财宝鹦鹉
  'BG36_113', // 97 飘荡祭品
  'BG37_008', // 98 小鬼大帝
  'BG37_015', // 99 海啸冲浪者
  'BG37_037', // 100 顽强的棘刺女巫
  'BG37_042', // 101 地穴爬行者
  'BG37_050', // 102 迸裂眼柄
  'BGDUO_700', // 103 虚空祭神复制师
  'BG37_870', // 104 墓地潜伏者
  'BG37_862', // 105 滑滑
  'BG37_180', // 106 机器人发射机
  'BG37_232', // 107 无情的追猎者
  'BG37_887', // 108 飘荡灯神
  'BG37_512', // 109 无面通灵师
  'BG37_322', // 110 巨狼幼崽
  'BG37_326', // 111 飞猴
  'BGS_078', // 112 巨大的金刚鹦鹉
  'BGS_123', // 113 酒馆旋风
  'BG20_104', // 114 狂棍野猪人
  'BG23_016', // 115 海礁探险者
  'BG24_018', // 116 蓝壳始祖龟
  'BG25_016', // 117 辛多雷直射手
  'BG26_137', // 118 裁脍鱼人
  'BG26_802', // 119 香蕉猛猿
  'BG26_810', // 120 火药运输工
  'BG26_814', // 121 苦情民谣歌手
  'BG26_817', // 122 刀剑收藏家
  'BG26_525', // 123 奇瑰打击乐手
  'BGDUO_108', // 124 镜中鬼怪
  'BGDUO_110', // 125 活泼的淡水元素
  'BG28_583', // 126 地卜大师鲁古格
  'BGDUO_112', // 127 墓后解说员
  'BG29_813', // 128 执念诗心龙
  'BG29_503', // 129 废铁残械
  'BGDUO31_203', // 130 狡捷灵蛇
  'BGDUO31_208', // 131 萨莱因铭文师
  'BGDUO31_212', // 132 螳螂妖国王
  'BG32_891', // 133 影舞者
  'BG32_332', // 134 鳛芙的学徒
  'BG32_340', // 135 噬渊施法者
  'BG32_873', // 136 灰烬腐蚀者
  'BG33_822', // 137 顶尖大盗
  'BG33_809', // 138 神圣火花机器人
  'BG34_865', // 139 爆焰灯神
  'BG34_690', // 140 疫病行尸
  'BG34_500', // 141 魔焰执行者
  'BG34_604', // 142 英勇的逆袭者
  'BG35_433', // 143 赤牙荆棘培育师
  'BG35_881', // 144 魔网浮灵
  'BG35_341', // 145 附魔哨卫
  'BG35_143', // 146 深水酋长
  'BG36_106', // 147 克熙尔割喉者
  'BG36_308', // 148 无面行动者
  'BG36_312', // 149 摧心招募者
  'BG36_204', // 150 猎头狮鹫
  'BG36_854', // 151 救援机器人
  'BG36_731', // 152 鬼影幻术师
  'BG36_245', // 153 符文奥术师
  'BG36_181', // 154 空气投球手
  'BG36_620', // 155 砰砰箱
  'BG37_007', // 156 痛苦汇集者
  'BG37_012', // 157 暮光截击飞龙
  'BG37_016', // 158 热火舞者
  'BG37_018', // 159 原型构筑机
  'BG37_019', // 160 硬锤英雄
  'BG37_035', // 161 无畏的冒险者
  'BG37_038', // 162 残暴的刺棘野猪人
  'BG37_039', // 163 萨隆邪铁巨怪
  'BG37_051', // 164 孢林感染者
  'BG37_054', // 165 复仇的布道者
  'BG37_871', // 166 惊悚管理员
  'BG37_863', // 167 灰雾渗透者
  'BG37_304', // 168 越时坐骑
  'BG37_231', // 169 违规的银行职员
  'BG37_886', // 170 整蛊灶火
  'BG37_864', // 171 豪壮的新兵
  'BG37_327', // 172 巨硕恐狼
  'BG37_330', // 173 强大的尤尔查
  'BG37_521', // 174 粘稠软泥怪
  'BG37_110', // 175 化骨亡灵
  'BGS_008', // 176 阴森巨蟒
  'BGS_012', // 177 坎格尔的学徒
  'BGS_020', // 178 蛮鱼斥候
  'BGS_041', // 179 奥术守护者卡雷苟斯
  'BGS_121', // 180 温和的灯神
  'BG23_318', // 181 莽神火车王
  'BG24_003', // 182 虚空幼龙
  'BG25_354', // 183 提图斯·瑞文戴尔
  'BG26_148', // 184 报废废铁回收机
  'BG28_550', // 185 竞技表演者
  'BGDUO_109', // 186 增援系统
  'BGDUO_120', // 187 井边许愿者
  'BG28_595', // 188 生火专家
  'BGDUO_121', // 189 堕落者信使
  'BG28_707', // 190 活化艾泽里特
  'BG30_124', // 191 雷鸣憎恶
  'BG26_867', // 192 三只小野猪
  'BG31_148', // 193 黑客鱼人
  'BG31_301', // 194 高效机师
  'BGDUO31_205', // 195 无私的观光客
  'BG32_820', // 196 火鳞囤积者
  'BG32_892', // 197 梦境审判官
  'BG33_821', // 198 船难海贼
  'BG33_825', // 199 骄傲的私掠者
  'BG33_883', // 200 剃刀沼泽织藤者
  'BG33_885', // 201 鲜血精研者
  'BG33_888', // 202 护猪牧人
  'BG34_858', // 203 空气亡魂
  'BG34_142', // 204 狂热变装鱼人
  'BG34_175', // 205 废铁枪骑士
  'BG34_633', // 206 龙族看护员
  'BG34_694', // 207 冬拥食尸鬼
  'BG35_152', // 208 虚空幼犬训练师
  'BGFYM_005', // 209 预言者阿菲拉斯
  'BG35_602', // 210 深潜巨兽
  'BG35_604', // 211 下水道老鼠头目
  'BG36_097', // 212 蛊心魔古厄夏
  'BG36_762', // 213 恶魔干扰者
  'BG36_704', // 214 萨满招潮者
  'BG37_006', // 215 散漫的睡魔
  'BG37_013', // 216 雷霆骑士
  'BG37_022', // 217 鳄鱼人园丁
  'BG37_023', // 218 血鳍智者
  'BG37_033', // 219 自由斗士
  'BG37_034', // 220 虚触大地祭司
  'BG37_049', // 221 污秽拷问者
  'BG37_052', // 222 蹒跚的暗影魔
  'BGDUO_701', // 223 克拉西斯破坏者
  'BG37_883', // 224 观潮元素
  'BG37_876', // 225 被缚的影魔
  'BG37_182', // 226 防御机械体
  'BG37_514', // 227 噩兆软泥怪
  'BG37_312', // 228 神殿守卫
  'BG37_323', // 229 蛙鸣魔法师
  'BG37_324', // 230 罗缇，魔暴龙形态
  'BG37_318', // 231 多面乐师
  'BG_LOE_077', // 232 布莱恩·铜须
  'BG26_ICC_901', // 233 达卡莱附魔师
  'BGS_018', // 234 巨狼戈德林
  'BG23_017', // 235 鲜血勇士
  'BG22_402', // 236 螳螂妖女皇
  'BG22_403', // 237 小瞎眼
  'BG26_354', // 238 合唱鱼人
  'BG26_523', // 239 提克迪奥斯
  'BG30_129', // 240 古墓捣蛋鬼
  'BG31_835', // 241 致命打击者
  'BG31_871', // 242 狂蝠恐惧卫士
  'BGDUO31_211', // 243 转运反应堆
  'BGDUO31_202', // 244 忠实的帮凶
  'BG32_821', // 245 邪火咒龙
  'BG32_822', // 246 火铸唤魔师
  'BG33_893', // 247 原始鱼人画家
  'BG33_823', // 248 空军上将罗杰斯
  'BG33_884', // 249 血吻督军
  'BG33_826', // 250 老迈的船长
  'BGDUO33_150', // 251 黑暗炫魔
  'BG34_692', // 252 被遗忘者纺织工
  'BG35_431', // 253 大地之歌萨满祭司
  'BG35_883', // 254 巴琳达·斯通赫尔斯
  'BG35_155', // 255 扭曲的愤怒卫士
  'BG36_109', // 256 疑之影
  'BG36_344', // 257 掠夺大师钩牙
  'BG36_352', // 258 无羁雷暴
  'BG36_640', // 259 守门融合怪
  'BG37_011', // 260 鳞甲龙君
  'BG37_014', // 261 裂地元素
  'BG37_173', // 262 电涌圣洁庇护机
  'BG37_178', // 263 明光生成机
  'BG37_888', // 264 沙漠决斗者
  'BG37_510', // 265 无情的看守
  'BG37_328', // 266 年迈的枭兽
  'BG25_034', // 267 杉德尔船长
  'BG26_149', // 268 极性B-Box拳手
  'BG27_016', // 269 萨格拉斯的勇士
  'BG27_017', // 270 黑曜石掠夺者
  'BGDUO_125', // 271 流沙幻象
  'BG31_999', // 272 缝合回收者
  'BG34_950', // 273 石器时代顽石
  'BG34_319', // 274 莱，至高守护者
  'BG34_320', // 275 最后的生物
  'BG34_322', // 276 坚韧的科多兽
  'BG34_145', // 277 未来鱼人
  'BG36_111', // 278 惧之煞
  'BG36_333', // 279 囚牢恶霸
  'BG34_Giant_001', // 280 时空扭曲卖艺者
  'BG34_Giant_007', // 281 时空扭曲吵吵机器人
  'BG34_Giant_009', // 282 时空扭曲雄斑虎
  'BG34_Giant_017', // 283 时空扭曲寻宝鱼人
  'BG34_Giant_039', // 284 时空扭曲大奖得主
  'BG34_Giant_041', // 285 时空扭曲护植绿龙
  'BG34_Giant_064', // 286 时空扭曲雏龙走私商
  'BG34_Giant_066', // 287 时空扭曲旱地元素
  'BG34_Giant_081', // 288 时空扭曲群居蛛魔
  'BG34_Giant_201', // 289 时空扭曲野猪
  'BG34_Giant_202', // 290 时空扭曲巨蜥
  'BG34_Giant_071', // 291 时空扭曲低音提琴鱼人
  'BG34_Giant_207', // 292 时空扭曲摩拉克力斯
  'BG34_Giant_580', // 293 时空扭曲拉格纳罗斯
  'BG34_Giant_305', // 294 时空扭曲地卜师
  'BG34_Giant_300', // 295 时空扭曲回溯者
  'BG34_Giant_074t', // 296 时空扭曲奈利的船
  'BG34_Giant_581', // 297 时空扭曲土狼
  'BG34_Giant_583', // 298 时空扭曲吞噬者
  'BG34_Giant_584', // 299 时空扭曲基尔里克
  'BG34_Giant_585', // 300 时空扭曲瓦拉斯塔兹
  'BG34_Giant_586', // 301 时空扭曲冰雪元素
  'BG34_Giant_589', // 302 时空扭曲水手
  'BG34_Giant_591', // 303 时空扭曲侍战者
  'BG34_Giant_593', // 304 时空扭曲匪徒
  'BG34_Giant_594', // 305 时空扭曲绿植
  'BG34_Giant_598', // 306 时空扭曲母舰
  'BG34_Giant_604', // 307 时空扭曲小费酒客
  'BG34_Giant_605', // 308 时空扭曲旅行者
  'BG34_Giant_360', // 309 时空扭曲影舞者
  'BG34_Giant_671', // 310 时空扭曲泽鲁斯
  'BG34_Giant_679', // 311 时空扭曲奇美拉
  'BG37_170', // 312 时空扭曲健身肌器人
  'BG37_Giant_836', // 313 时空扭曲雪崩召唤者
  'BG37_Giant_815', // 314 时空扭曲野猪预言者
  'BG37_Giant_896', // 315 时空扭曲反射工程师
  'BG37_Giant_825', // 316 时空扭曲盗墓贼
  'BG37_Giant_910', // 317 时空扭曲福尔摩斯
  'BG37_Giant_300', // 318 时空扭曲双头飞龙
  'BG37_Giant_301', // 319 时空扭曲水果商贩
  'BG37_Giant_522', // 320 时空扭曲摧心怪
  'BG37_Giant_523', // 321 时空扭曲公爵
  'BG37_Giant_525', // 322 时空扭曲增生体
  'BG37_Giant_230', // 323 时空扭曲爆破手
  'BG37_Giant_304', // 324 时空扭曲实验室助理
  'BG37_Giant_305', // 325 时空扭曲挑食魔犬
  'BG37_Giant_306', // 326 时空扭曲混响幼龙
  'BG34_Giant_038', // 327 时空扭曲伊莉斯
  'BG34_Giant_067', // 328 时空扭曲商贩元素
  'BG34_Giant_082', // 329 时空扭曲回收师
  'BG34_Giant_069', // 330 时空扭曲吹笛人
  'BG34_Giant_072', // 331 时空扭曲弹跳鱼
  'BG34_Giant_204', // 332 时空扭曲匪贼
  'BG34_Giant_208', // 333 时空扭曲帕格
  'BG34_Giant_209', // 334 时空扭曲武道家
  'BG34_Giant_306', // 335 时空扭曲爵士乐手
  'BG34_Giant_302', // 336 时空扭曲旋翼机
  'BG34_Giant_590', // 337 时空扭曲烂肠
  'BG34_Giant_602', // 338 时空扭曲的雷
  'BG37_Giant_891', // 339 时空扭曲氏族训练官
  'BG37_Giant_806', // 340 时空扭曲柔术鱼人
  'BG37_Giant_835', // 341 时空扭曲喷涌元素
  'BG37_Giant_816', // 342 时空扭曲废料铁匠
  'BG37_Giant_895', // 343 时空扭曲高级侦查员
  'BG37_516', // 344 时空扭曲刀客
  'BG37_Giant_899', // 345 时空扭曲米罗克
  'BG37_Giant_911', // 346 时空扭曲深海融合怪
  'BG37_Giant_302', // 347 时空扭曲巨狼幼崽
  'BG37_Giant_520', // 348 时空扭曲通灵师
  'BG37_Giant_521', // 349 时空扭曲士兵
  'BG37_Giant_524', // 350 时空扭曲腐质
  'BG37_Giant_170', // 351 时空扭曲清理机器人
  'BG37_Giant_805', // 352 时空扭曲真菌学家
  'BG37_Giant_307', // 353 时空扭曲暮光截击飞龙
  'BG34_Giant_006', // 354 时空扭曲熔融岩石
  'BG34_Giant_035', // 355 时空扭曲闪鳞纳迦
  'BG34_PreMadeChamp_011', // 356 时空扭曲大恶魔
  'BG34_PreMadeChamp_022', // 357 时空扭曲彩鳞龙
  'BG34_PreMadeChamp_031', // 358 时空扭曲雷云元素
  'BG34_PreMadeChamp_067', // 359 时空扭曲掠夺者
  'BG34_PreMadeChamp_076', // 360 时空扭曲血缚野猪人
  'BG34_Giant_110', // 361 时空扭曲海玻璃
  'BG34_Giant_206', // 362 时空扭曲奔波尔霸
  'BG34_Giant_314', // 363 时空扭曲诗心龙
  'BG34_Giant_333', // 364 时空扭曲侦查员
  'BG34_Giant_328', // 365 时空扭曲海浪剃刀号
  'BG34_PreMadeChamp_032', // 366 时空扭曲基材元素
  'BG34_Giant_595', // 367 时空扭曲塔穆佐
  'BG34_Giant_596', // 368 时空扭曲阿克蒙德
  'BG34_Giant_597', // 369 时空扭曲不朽者
  'BG34_Giant_318', // 370 时空扭曲小瞎眼
  'BG34_Giant_320', // 371 时空扭曲秘法师
  'BG34_Giant_324', // 372 时空扭曲召唤师
  'BG34_PreMadeChamp_078', // 373 时空扭曲强盗
  'BG34_Giant_608', // 374 时空扭曲小野猪
  'BG34_Giant_644', // 375 时空扭曲宝石切分者
  'BG34_Giant_618', // 376 时空扭曲看管者
  'BG34_Giant_676', // 377 时空扭曲小号手
  'BG34_Giant_677', // 378 时空扭曲战争机兵
  'BG34_Giant_680', // 379 时空扭曲收藏家
  'BG34_Giant_342', // 380 时空扭曲魔巫
  'BG34_Giant_684', // 381 时空扭曲米斯拉克斯
  'BG34_Giant_801', // 382 时空扭曲航天鱼人
  'BG37_176', // 383 时空扭曲强光护卫
  'BG37_181', // 384 时空扭曲机鱼圣者
  'BG37_Giant_831', // 385 时空扭曲虚空构造体
  'BG37_Giant_810', // 386 时空扭曲獠牙队长
  'BG37_Giant_820', // 387 时空扭曲中士
  'BG37_Giant_897', // 388 时空扭曲提克特斯
  'BG37_515', // 389 时空扭曲复制者
  'BG37_Giant_826', // 390 时空扭曲镜像法师
  'BG37_Giant_823', // 391 时空扭曲刃豹
  'BG37_Giant_894', // 392 时空扭曲混编战团
  'BG37_Giant_900', // 393 时空扭曲融合巨怪
  'BG37_Giant_902', // 394 时空扭曲融合独行团
  'BG37_Giant_303', // 395 时空扭曲啮笼鼠
  'BG37_Giant_528', // 396 时空扭曲转化者
  'BG37_Giant_529', // 397 时空扭曲虚空祭神师
  'BG37_Giant_532', // 398 时空扭曲青铜门卫
  'BG37_Giant_533', // 399 时空扭曲废铁残械
  'BG37_Giant_231', // 400 时空扭曲前台礼宾
  'BG37_Giant_232', // 401 时空扭曲投递员
  'BG37_Giant_535', // 402 时空扭曲甜食狂
  'BG37_Giant_402', // 403 时空扭曲未来的斗士
  'BG37_Giant_500', // 404 时空扭曲哈霍兰
  'BG37_Giant_503', // 405 时空扭曲恐惧卫士
  'BG34_Giant_032', // 406 时空扭曲诺米
  'BG34_Giant_042', // 407 时空扭曲变色龙
  'BG34_PreMadeChamp_004', // 408 时空扭曲丛林狮王
  'BG34_PreMadeChamp_013', // 409 时空扭曲小鬼渗透者
  'BG34_PreMadeChamp_049', // 410 时空扭曲惊涛鱼人
  'BG34_PreMadeChamp_065', // 411 时空扭曲劫掠者
  'BG34_PreMadeChamp_083', // 412 时空扭曲阿努巴拉克
  'BG34_Giant_102', // 413 时空扭曲狂棍野猪人
  'BG34_Giant_205', // 414 时空扭曲娜拉
  'BG34_PreMadeChamp_200', // 415 时空扭曲百夫长
  'BG34_Giant_331', // 416 时空扭曲战争食尸鬼
  'BG34_Giant_321', // 417 时空扭曲合唱鱼人
  'BG34_Giant_327', // 418 时空扭曲佩吉
  'BG34_Giant_311', // 419 时空扭曲破坏魔
  'BG34_Giant_777', // 420 时空扭曲巨怪
  'BG34_Giant_120', // 421 时空扭曲解译者
  'BG34_Giant_313', // 422 时空扭曲基尔加丹
  'BG34_Giant_319', // 423 时空扭曲鱼人画家
  'BG34_Giant_609', // 424 时空扭曲食尸卡布拉
  'BG34_Giant_362', // 425 时空扭曲戈德林
  'BG34_Giant_370', // 426 时空扭曲陆行鸟
  'BG37_Giant_830', // 427 时空扭曲雷霆骑士
  'BG37_Giant_801', // 428 时空扭曲投喂手
  'BG37_Giant_892', // 429 时空扭曲瓦洛
  'BG37_Giant_822', // 430 时空扭曲梦魇
  'BG37_Giant_811', // 431 时空扭曲坚忍野猪
  'BG37_Giant_812', // 432 时空扭曲宝石走私商
  'BG37_Giant_901', // 433 时空扭曲随从滚球
  'BG37_Giant_526', // 434 时空扭曲克熙尔
  'BG37_Giant_531', // 435 时空扭曲恩佐斯的子嗣
  'BG37_Giant_171', // 436 时空扭曲圣洁庇护机
  'BG37_Giant_172', // 437 时空扭曲泡泡机器人
  'BG37_Giant_534', // 438 时空扭曲苟拉斯之眼
  'BG37_Giant_400', // 439 时空扭曲越时坐骑
  'BG37_Giant_401', // 440 时空扭曲高效机师
  'BG37_Giant_502', // 441 时空扭曲摇滚堕落者
  'BG37_Giant_893', // 442 时空扭曲姆诺兹多
  'BGFYM_000', // 443 克苏恩
  'BGFYM_009', // 444 恩佐斯
  'BGFYM_011', // 445 亚煞极
  'TB_BaconShop_HERO_01_Buddy', // 446 军情七处斥候
  'TB_BaconShop_HERO_08_Buddy', // 447 日蚀伊利达雷
  'TB_BaconShop_HERO_02_Buddy', // 448 迦拉克隆的使徒
  'TB_BaconShop_HERO_10_Buddy', // 449 锈水大亨
  'TB_BaconShop_HERO_11_Buddy', // 450 鲁西弗隆
  'TB_BaconShop_HERO_12_Buddy', // 451 鸽群领主
  'TB_BaconShop_HERO_14_Buddy', // 452 长者塔格瓦格
  'TB_BaconShop_HERO_15_Buddy', // 453 走失的卡尔
  'TB_BaconShop_HERO_16_Buddy', // 454 零食商人
  'TB_BaconShop_HERO_17_Buddy', // 455 源质松鼠炸弹
  'TB_BaconShop_HERO_18_Buddy', // 456 海象人海盗
  'TB_BaconShop_HERO_21_Buddy', // 457 街头魔术师
  'TB_BaconShop_HERO_22_Buddy', // 458 阿尔福斯
  'TB_BaconShop_HERO_23_Buddy', // 459 污物投掷者
  'TB_BaconShop_HERO_25_Buddy', // 460 破土杂兵
  'TB_BaconShop_HERO_27_Buddy', // 461 解冻的勇士
  'TB_BaconShop_HERO_28_Buddy', // 462 发条助手
  'TB_BaconShop_HERO_29_Buddy', // 463 克苏恩的触手
  'TB_BaconShop_HERO_33_Buddy', // 464 混合体
  'TB_BaconShop_HERO_34_Buddy', // 465 迷你憎恶
  'TB_BaconShop_HERO_35_Buddy', // 466 尤格-萨隆侍战者
  'TB_BaconShop_HERO_36_Buddy', // 467 帽商艾舍尔
  'TB_BaconShop_HERO_37_Buddy', // 468 基尔里克
  'TB_BaconShop_HERO_38_Buddy', // 469 疯狂的猴子
  'TB_BaconShop_HERO_39_Buddy', // 470 泰坦守护者
  'TB_BaconShop_HERO_40_Buddy', // 471 “威武战驹”麦克斯韦
  'TB_BaconShop_HERO_41_Buddy', // 472 高级探墓员
  'TB_BaconShop_HERO_42_Buddy', // 473 初级导航员
  'TB_BaconShop_HERO_43_Buddy', // 474 布莱恩的宝贝蛋
  'TB_BaconShop_HERO_45_Buddy', // 475 铁杆匪徒
  'TB_BaconShop_HERO_49_Buddy', // 476 玛格努斯·法力风暴
  'TB_BaconShop_HERO_50_Buddy', // 477 老练的猎人
  'TB_BaconShop_HERO_52_Buddy', // 478 希奈丝特拉
  'TB_BaconShop_HERO_53_Buddy', // 479 踏梦者瓦莉瑟瑞娅
  'TB_BaconShop_HERO_55_Buddy', // 480 闪鳍预言者
  'TB_BaconShop_HERO_56_Buddy', // 481 瓦拉斯塔兹
  'TB_BaconShop_HERO_57_Buddy', // 482 克罗米
  'TB_BaconShop_HERO_58_Buddy', // 483 魔枢领主
  'TB_BaconShop_HERO_59_Buddy', // 484 恶魔猎手斯克里布
  'TB_BaconShop_HERO_60_Buddy', // 485 炽手百夫长
  'TB_BaconShop_HERO_62_Buddy', // 486 暗影守望者
  'TB_BaconShop_HERO_64_Buddy', // 487 达戈维克·黏趾
  'TB_BaconShop_HERO_67_Buddy', // 488 狂暴的选手
  'TB_BaconShop_HERO_68_Buddy', // 489 鲨鱼饵
  'TB_BaconShop_HERO_70_Buddy', // 490 小克
  'TB_BaconShop_HERO_71_Buddy', // 491 詹迪斯的学徒
  'TB_BaconShop_HERO_72_Buddy', // 492 巴罗夫的扈从
  'TB_BaconShop_HERO_74_Buddy', // 493 常青绿植
  'TB_BaconShop_HERO_75_Buddy', // 494 护灯人
  'TB_BaconShop_HERO_76_Buddy', // 495 空气之灵
  'TB_BaconShop_HERO_78_Buddy', // 496 冰雪元素
  'TB_BaconShop_HERO_90_Buddy', // 497 布尔斯
  'TB_BaconShop_HERO_91_Buddy', // 498 弗里斯杰
  'TB_BaconShop_HERO_92_Buddy', // 499 亚煞极幼体
  'TB_BaconShop_HERO_93_Buddy', // 500 恩佐斯幼体
  'TB_BaconShop_HERO_94_Buddy', // 501 奖券收集者
  'TB_BaconShop_HERO_95_Buddy', // 502 游荡树人
  'BG20_HERO_242_Buddy', // 503 科多兽宝宝
  'BG20_HERO_100_Buddy', // 504 冰嚎，强力猛狼
  'BG20_HERO_101_Buddy', // 505 幼年雷象
  'BG20_HERO_102_Buddy', // 506 德拉诺什·萨鲁法尔
  'BG20_HERO_103_Buddy', // 507 亡首圣贤
  'BG20_HERO_201_Buddy', // 508 加德林大师
  'BG20_HERO_202_Buddy', // 509 雷·火掌
  'BG20_HERO_301_Buddy', // 510 噩梦软浆怪
  'BG21_HERO_000_Buddy', // 511 法莫斯队长
  'BG20_HERO_280_Buddy', // 512 活体梦魇
  'BG20_HERO_282_Buddy', // 513 怪物
  'BG20_HERO_283_Buddy', // 514 飞行训练师
  'BG21_HERO_030_Buddy', // 515 载人飓风机甲
  'BG21_HERO_010_Buddy', // 516 典狱官塞尔沃特
  'BG21_HERO_020_Buddy', // 517 副厨师长
  'BG22_HERO_000_Buddy', // 518 大钳蟹
  'BG22_HERO_004_Buddy', // 519 瓦尔登的水波勇士
  'BG22_HERO_001_Buddy', // 520 幽灵迅猛龙
  'BG22_HERO_002_Buddy', // 521 霜狼军官
  'BG22_HERO_003_Buddy', // 522 雷矛军官
  'BG22_HERO_200_Buddy', // 523 潜水清扫机
  'BG22_HERO_201_Buddy', // 524 水下大厨
  'BG22_HERO_305_Buddy', // 525 雏龙群
  'BG23_HERO_303_Buddy', // 526 蛙生
  'BG23_HERO_201_Buddy', // 527 塔穆佐
  'BG23_HERO_305_Buddy', // 528 垂滴的蜡烛巨龙
  'BG23_HERO_306_Buddy', // 529 纳萨诺斯·凋零者
  'BG24_HERO_100_Buddy', // 530 阴蔽的权贵
  'BG24_HERO_204_Buddy', // 531 强化医疗机
  'TB_BaconShop_HERO_702_Buddy', // 532 渊誓囚魂者
  'BG25_HERO_100_Buddy', // 533 烂肠
  'BG25_HERO_103_Buddy', // 534 阴暗构造体
  'BG26_HERO_104_Buddy', // 535 摇滚犀牛阿卡里
  'BG26_HERO_101_Buddy', // 536 辉金水手
  'BG25_HERO_105_Buddy', // 537 星探
  'BG27_HERO_801_Buddy', // 538 维拉努斯，风暴之王的坐骑
  'BG26_HERO_102_Buddy', // 539 庄严乐师
  'BGDUO_HERO_100_Buddy', // 540 无面者
  'BGDUO_HERO_101_Buddy', // 541 神奇黏液宝宝
  'BGDUO_HERO_222_Buddy', // 542 威猛的哈尔弗斯
  'BGDUO_HERO_223_Buddy', // 543 睿智的哈尔弗斯
  'BG28_HERO_400_Buddy', // 544 对子六
  'BG28_HERO_800_Buddy', // 545 遗物学会侍从
  'BG28_HERO_801_Buddy', // 546 九蛙
  'BGDUO_HERO_104_Buddy', // 547 楚先生
  'BG30_HERO_304_Buddy', // 548 神奇的搬运工
  'BG32_HERO_001_Buddy', // 549 玛洛恩
  'BG31_HERO_003_Buddy', // 550 外域阳光元素
  'BG31_HERO_005_Buddy', // 551 迷你泽里克
  'BG31_HERO_006_Buddy', // 552 宇宙档案馆
  'BG31_HERO_801_Buddy', // 553 泰凯斯·芬利
  'BG31_HERO_802_Buddy', // 554 普罗比斯
  'BG31_HERO_811_Buddy', // 555 断角
  'BG32_HERO_002_Buddy', // 556 拉链
  'BG33_HERO_000_Buddy', // 557 石壳守卫
  'BG22_HERO_001p_t1et', // 558 石元素
  'TB_BaconShop_HP_033t', // 559 融合怪
  'TB_BaconShop_HP_105t', // 560 恩佐斯的鱼
  'BG22_HERO_305t', // 561 奥妮克希亚雏龙
  'BG21_HERO_030t', // 562 斯尼德的新伐木机
  'BG25_HERO_100pt', // 563 普崔塞德的作品
  'BG23_HERO_201pt', // 564 厄祖玛特的触须
  'BG23_HERO_201pt2', // 565 厄祖玛特的触须
  'BG23_HERO_201pt3', // 566 厄祖玛特的触须
  'BG23_HERO_201pt4', // 567 厄祖玛特的触须
  'BG23_HERO_201pt5', // 568 厄祖玛特的触须
  'BG23_HERO_201pt6', // 569 厄祖玛特的触须
  'BG31_HERO_801pt', // 570 战列巡航舰
  'BG31_HERO_802pt', // 571 巨像
  'BG31_HERO_802pt1', // 572 航母
  'BG31_HERO_802pt1t', // 573 拦截机
  'BG31_HERO_802pt4', // 574 不朽者
  'BG31_HERO_802pt5', // 575 虚空辉光舰
  'BG31_HERO_802pt7', // 576 母舰
  'BG31_HERO_811t', // 577 幼虫
  'BG31_HERO_811t2', // 578 跳虫
  'BG31_HERO_811t3', // 579 蟑螂
  'BG31_HERO_811t4', // 580 刺蛇
  'BG31_HERO_811t5', // 581 爆虫
  'BG31_HERO_811t6', // 582 异龙
  'BG31_HERO_811t7', // 583 潜伏者
  'BG31_HERO_811t8', // 584 飞蛇
  'BG31_HERO_811t9', // 585 感染者
  'BG31_HERO_811t10', // 586 雷兽
  'BG_EX1_170', // 587 帝王眼镜蛇
  'BG33_300', // 588 全视长者
  'BG29_864t', // 589 荒弃魔像
  'BG31_171t', // 590 卫星
  'BG_UNG_999t2t1', // 591 植物
  'BG19_010t', // 592 半甲龟
  'BG25_010t', // 593 援手
  'BG26_175', // 594 惊喜元素
  'BG26_800t', // 595 豹宝宝
  'BG35_150t', // 596 恶魔饲料
  'BG36_305', // 597 成长软泥怪
  'BG37_330t', // 598 猿猴
  'BGFYM_002t', // 599 畸变触手
  'BGS_115t', // 600 水滴元素
  'BG_BOT_312t', // 601 微型机器人
  'BG_CFM_315t', // 602 雌斑虎
  'BG_ICC_026t', // 603 骷髅
  'BG25_009', // 604 永恒召唤者
  'BG27_518', // 605 茉艾拉·铜须
  'BGS_009', // 606 光牙执行者
  'BGS_043', // 607 姆诺兹多
  'BG26_350', // 608 低音提琴鱼人
  'BG26_537', // 609 缤纷冰灵
  'BG27_513', // 610 潮汐先知摩戈尔
  'BG30_MagicItem_442t', // 611 鲜血魔像
  'BG31_176', // 612 砰砰博士的怪物
  'BG31_360', // 613 奥术巨怪
  'BG31_826', // 614 金币诈骗犯
  'BG33_890t', // 615 魔鳍学徒
  'BG_EX1_564', // 616 无面操纵者
], byId=new Map(keys.map((id,i)=>[id,i]));
const GEM='BG20_GEM', CHEST='BG36_520t', COIN='BG28_810', FOOD='BG35_150t';
const kw=['taunt','shield','reborn','venom','windfury','sturdy'];
const evocations=['BG37_890','BG37_891','BG37_892','BG37_893'];
const bounties=['BG33_811','BG33_812','BG33_813','BG33_814','BG33_815'];
const whelps=['WHELP_BLUE','WHELP_RED','WHELP_BLACK','WHELP_GREEN','WHELP_BRONZE'];
const ix=u=>u&&byId.get(BG.base(u));
const rec=u=>BG.card(u);
const gold=u=>u.golden||rec(u)?.base?2:1;
const label=u=>rec(u)?.text||'';
const isUnit=u=>rec(u)?.type==='随从';
const isSpell=u=>rec(u)?.category==='酒馆法术'||!!u?.data?.tavern;
const hasCry=u=>/战吼[，：]/.test(label(u));
const hasEnd=u=>/回合结束时/.test(label(u))||!!magCount(u,6)||!!u.data.echoA;
const isTwist=u=>/时空扭曲/.test(rec(u)?.category||'');
const statsSpell=u=>isSpell(u)&&(/\+\d+/.test(label(u))||BG.base(u)==='BG35_911');
const tier=u=>Number(rec(u)?.tier)||0;
const inc=(o,k,n=1)=>o[k]=(o[k]||0)+n;
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
const pick=(s,a)=>a&&a.length?BG.pick(s,a):null;
const friend=(p,u)=>p.board.includes(u);
const others=(p,u)=>p.board.filter(t=>t!==u);
const tribe=(a,r)=>a.filter(t=>isUnit(t)&&BG.is(t,r));
const pool=(s,p,r,t)=>BG.pool(s,p,t||p.tier).filter(id=>(!r||BG.is(id,r))&&(!t||tier(id)===t));
const spells=(s,p,t)=>BG.pool(s,p,t||p.tier,'酒馆法术').filter(id=>!t||tier(id)===t);
const twists=(s,large,cost,any=false)=>BG.all.filter(c=>(!c.subsets?.length||c.subsets.some(r=>s.tribes.includes(r)))&&c.category===(large?'大型':'小型')+'时空扭曲'&&(any||isUnit(c.id))&&(!cost||c.cost===cost)).map(c=>c.id);
const team=(s,p)=>[p,BG.mate(s,p)].filter(Boolean);
const total=(s,p,k)=>team(s,p).reduce((n,q)=>n+(q.count[k]||0),0);
const neighbors=(a,u)=>[a[a.indexOf(u)-1],a[a.indexOf(u)+1]].filter(Boolean);
const high=(s,a,k='hp')=>pick(s,a.filter(u=>u[k]===Math.max(...a.map(t=>t[k]))));
const sameType=(s,u,t)=>s.tribes.some(r=>BG.is(u,r)&&BG.is(t,r));
function diverse(s,p){
 const a=[];
 for(const r of BG.sample(s,s.tribes,s.tribes.length)){
  const u=pick(s,tribe(p.board,r).filter(t=>!a.includes(t)));
  if(u)a.push(u);
 }
 return a;
}
function buff(u,a,h=a){if(u&&(a||h))BG.buff(u,a,h);}
function boost(arr,a,h=a){for(const u of arr)buff(u,a,h);}
function absorb(u,t,n=1){if(u&&t)buff(u,t.atk*n,t.hp*n);}
function gain(s,p,id,n=1){if(p&&id)each(n,()=>BG.give(s,p,id));}
function roll(s,p,ids,n=1){each(n,()=>gain(s,p,pick(s,ids)));}
function discover(s,p,ids,n=1,mode='give',data={},title='发现'){
 if(!ids.length)return;
 each(n,()=>{
  const list=BG.sample(s,ids,3),detail={...data};
  if(mode==='give')detail.pool=true;
  if(mode==='r:dark'&&globalThis.BGPowers?.darks){
   detail.gifts={};detail.labels={};
   for(const id of list){
    const gift=pick(s,BGPowers.darks(s,p,BG.unit(s,id)));
    if(gift){detail.gifts[id]=gift;detail.labels[id]=rec(gift).name+' · '+label(gift);}
   }
  }
  BG.choice(s,p,list,title,mode,detail);
 });
}
function keyword(s,u,n=1,tmp=false,list=kw){
 if(!u)return;
 for(const k of BG.sample(s,list.filter(k=>!u[k]),n)){
  if(tmp)BG.temp(u,k);else u[k]=true;
 }
}
const copyKw=(u,t)=>{if(t)for(const k of kw)if(t[k])u[k]=true;};
const countKw=a=>kw.filter(k=>a.some(u=>u[k])).length;
const magCount=(u,i)=>(u.data?.magnets||[]).reduce((n,id)=>n+(ix(id)===i?gold(id):0),0);
const count=(p,i)=>p.board.reduce((n,t)=>n+(ix(t)===i?gold(t):0),0);
function times(s,u,k,limit=1){
 const d=u.data;
 if(d[k+'Turn']!==s.turn){d[k+'Turn']=s.turn;d[k]=0;}
 if(d[k]>=limit)return false;
 d[k]++;return true;
}
function mission(u,n,fn,by=1){
 const d=u.data;
 if(!d.done&&inc(d,'progress',by)>=n){d.done=true;fn();}
}
function every(u,n,fn,by=1){
 inc(u.data,'progress',by);
 while(u.data.progress>=n){u.data.progress-=n;fn();}
}
function spellStats(p,a,h=a){inc(p.flags,'spellA',a);inc(p.flags,'spellH',h);}
function gemStats(p,a,h=a){inc(p.flags,'gemA',a);inc(p.flags,'gemH',h);}
function shopUp(p,a,h=a){inc(p.flags,'shopA',a);inc(p.flags,'shopH',h);boost(p.shop.filter(isUnit),a,h);}
function elemUp(p,n){inc(p.flags,'elementShop',n);boost(tribe(p.shop,'元素'),n);}
function chest(s,p,n=1){
 const c=p.hand.find(t=>t.id===CHEST);
 if(!c){gain(s,p,CHEST);return;}
 c.data.left=(c.data.left??5)-n;
 if(c.data.left<=0){
  p.hand.splice(p.hand.indexOf(c),1);
  const id=pick(s,pool(s,p).filter(t=>s.tribes.some(r=>BG.is(t,r))&&rec(t).gold));
  if(id)gain(s,p,rec(id).gold);
 }
}
function linked(s,p,ids,n,keep){
 const group=inc(p.flags,'linkId');
 each(n,()=>{
  const id=pick(s,ids);
  if(id){const u=BG.unit(s,id);u.data.link=group;u.data.keep=keep;BG.give(s,p,u);}
 });
}
function unlink(s,p,u){
 const k=u?.data?.link;if(!k)return;
 delete u.data.link;
 for(const t of p.hand.slice())if(t.data.link===k&&--t.data.keep<=0){
  delete t.data.link;
  BG.discard(s,p,t);
 }
}
function destroy(s,p,t,eat=false){
 const pos=p.board.indexOf(t);if(pos<0)return false;
 p.board.splice(pos,1);
 if(!eat)globalThis.BGFight?.rattle?.(s,p,t,pos);
 BG.release(s,t);return true;
}
function devour(s,p,u,t,n=1){
 if(!t||!u)return;
 const pos=p.shop.indexOf(t);
 if(pos>=0){p.shop.splice(pos,1);BG.release(s,t);}
 absorb(u,t,n);BG.trigger(s,p,'eat',{u,t});
}
function magnet(s,p,u,t,mirror=false){
 if(!t||!friend(p,t)||t===u)return false;
 absorb(t,u);copyKw(t,u);
 const mags=t.data.magnets||(t.data.magnets=[]);
 mags.push(u.id,...(u.data.magnets||[]));
 if(ix(u)===378)absorb(t,t,gold(u));
 if(ix(u)===554&&BG.is(t,'机械'))BG.golden(s,p,t);
 if(!mirror){
  const stock=t.data.stock??={};
  for(const [key,n] of Object.entries(u.data.stock||{}))inc(stock,key,n);
  inc(p.count,'magnet');
  BG.trigger(s,p,'magnet',{u,t});
 }
 return true;
}
// Continuous bonuses are deltas. Copies retain their original applied amount;
// entering the board, being sold and re-entering do not stack an aura twice.
function global(s,p,u){
 if(!u||!isUnit(u))return;
 const d=u.data,i=ix(u),m=gold(u),f=p.flags;
 let a=0,h=0;
 if(i===15){u.golden=true;d.noReward=true;}
 if(i===549){const n=Math.floor((p.count.spent||0)/3)*m;a+=n;h+=n;}
 if(BG.is(u,'亡灵'))a+=f.undeadA||0;
 if(BG.is(u,'野兽')){a+=f.beastA||0;h+=f.beastH||0;}
 switch(i){
 case 39:{const n=Math.max(0,(p.count.automaton||0)-(d.autoCounted?1:0));a+=4*m*n;h+=2*m*n;break;}
 case 131:{const n=4*m*(p.count.duo208||0);a+=n;h+=n;break;}
 case 156:a+=m*(p.count.hurt||0);h+=2*m*(p.count.hurt||0);break;
 case 321:a+=3*m*(p.count.discard||0);h+=3*m*(p.count.discard||0);break;
 case 609:a+=2*m*(p.count.elemental||0);h+=m*(p.count.elemental||0);break;
 case 612:a+=2*m*(p.count.magnet||0);h+=2*m*(p.count.magnet||0);break;
 }
 if(i===243||d.magnets?.length){
  const n=3*((i===243?m:0)+magCount(u,243))*total(s,p,'pass');
  a+=n;h+=n;
 }
 buff(u,a-(d.globalA||0),h-(d.globalH||0));d.globalA=a;d.globalH=h;
}
function mark(u){u.data.wasKw=kw.filter(k=>u[k]);u.data.wasA=u.atk;u.data.wasH=u.hp;}
function sync(s,p){
 for(const u of [...p.hand,...p.shop,...p.board])global(s,p,u);
 for(const t of p.board.slice()){
  const d=t.data;
  if(!d.wasKw)mark(t);
  const added=kw.filter(k=>t[k]&&!d.wasKw.includes(k)),a=t.atk-d.wasA,h=t.hp-d.wasH;
  mark(t);
  if(a>0||h>0){
   const i=ix(t),m=gold(t);
   if(a>0){
    buff(t,0,count(p,286)*3);d.wasH=t.hp;
    if(i===387)inc(d,'growth');
   }
   for(const v of p.board)if(v!==t){
    if(ix(v)===463&&ix(t)!==463)BG.tempBuff(v,gold(v),gold(v));
    if(ix(v)===464&&ix(t)===559)buff(v,Math.max(0,a)*gold(v),Math.max(0,h)*gold(v));
    if(ix(v)===470&&ix(t)!==470&&h>0)buff(v,0,h*gold(v));
   }
   if(i===349)buff(p.god,Math.max(a,0)*m,Math.max(h,0)*m);
   if(BG.is(t,'鱼人'))for(const u of p.hand)if(ix(u)===382)buff(u,3*gold(u),2*gold(u));
  }
  for(const key of added)BG.trigger(s,p,'keyword',{t,key});
  if(ix(t)===18&&t.atk>=6)mission(t,1,()=>{t.shield=true;});
  if(ix(t)===21&&p.board.length>=7)mission(t,1,()=>boost(p.board,2*gold(t),gold(t)));
 }
}
function decorate(s,p,u){
 if(!isUnit(u))return;
 if(ix(u)===15){u.golden=true;u.data.noReward=true;}
 if(BG.is(u,'元素'))buff(u,p.flags.elementShop||0);
 if(tier(u)<=3)buff(u,p.flags.lowShop||0);
 buff(u,p.round.shopBoost||0);
 global(s,p,u);
}
function aura(p){return count(p,145)+2*count(p,287)+p.board.reduce((n,u)=>n+magCount(u,145),0);}
function casts(s,p,u,t){
 let n=1;
 if(friend(p,t))n+=count(p,254);
 if(bounties.includes(u.id||u))n+=count(p,199);
 return n;
}
function price(s,p,type,cost,u){
 if(type==='pass'&&(p.round.pass||0)<count(p,36))return 0;
 if(type==='refresh'&&((p.round.bloodRefresh||0)<2*count(p,69)||freeRat(p)))return 0;
 if(!u)return cost;
 if(type==='sell'&&ix(u)===116&&p.flags.lost)return 5*gold(u);
 if(type!=='buy')return cost;
 if(ix(u)===22)cost=Math.min(2,cost);
 if(isSpell(u))cost-=(p.flags.spellDiscount||0)+(statsSpell(u)?count(p,400):0);
 if(hasCry(u))cost-=count(p,403)+(p.flags.bcryDiscount?1:0);
 return Math.max(0,cost-(u.data?.discount||0));
}
function freeRat(p){return !!p.heroData.rat&&count(p,451)>0&&!tribe(p.shop,p.heroData.rat).length;}
function healthRefresh(s,p){
 if(freeRat(p))return false;
 if((p.round.bloodRefresh||0)>=2*count(p,69))return false;
 inc(p.round,'bloodRefresh');BG.hurt(s,p,1);return true;
}
function targets(s,p,u){
 const friends=others(p,u),all=friends.concat(p.shop.filter(isUnit));
 switch(ix(u)){
 case 73:case 135:return tribe(friends,'亡灵');
 case 78:case 616:return all;
 case 79:return tribe(all,'野兽');
 case 84:return friends;
 case 121:return tribe(all,'海盗');
 case 129:return tribe(friends,'机械');
 case 171:return p.hand.filter(t=>isUnit(t)&&t!==u);
 case 267:return friends.filter(t=>tier(t)>0&&tier(t)<=6&&!t.golden&&rec(t).gold);
 case 428:return tribe(all,'鱼人').filter(t=>!t.golden&&rec(t).gold);
 default:return buddyTargets(s,p,u);
 }
}
function whelp(s,p,n,cast=false){
 const ids=whelps.filter(id=>rec(id));
 each(n,()=>{
  const id=pick(s,ids.length?ids:[keys[34],keys[84],keys[196]]);
  const t=BG.give(s,p,id);if(t&&cast)BG.cry(s,p,t);
 });
}
function cry(s,p,u,t){
 const i=ix(u),m=gold(u),f=p.flags,b=p.board;
 const a=targets(s,p,u);if(a&&!a.includes(t))t=pick(s,a);
 const give=(id,n=1)=>gain(s,p,id,m*n);
 switch(i){
 case 2:give(GEM,2);break;
 case 5:BG.summon(s,p,m>1&&rec(keys[602]).gold||keys[602],friend(p,u)?b.indexOf(u)+1:b.length);break;
 case 12:keyword(s,u,m);break;
 case 13:elemUp(p,m);break;
 case 14:inc(f,'spellDiscount',m);break;
 case 20:buff(p.god,2*m,m);break;
 case 28:inc(f,'undeadA',m);break;
 case 32:gemStats(p,0,m);break;
 case 34:boost(tribe(others(p,u),'龙'),m);break;
 case 37:gain(s,BG.mate(s,p),COIN,m);break;
 case 47:case 324:inc(f,'food730',3);if(m>1)inc(f,'goldFood',3);break;
 case 51:case 323:chest(s,p,m);break;
 case 58:give('BG37_900');break;
 case 59:give('BG28_897',2);break;
 case 70:give('BG28_503',2);break;
 case 73:if(t&&destroy(s,p,t))give(BG.base(t));break;
 case 78:buff(t,(2+total(s,p,'commanders'))*m);break;
 case 84:if(t)each(m,()=>BG.cast(s,p,'BG28_814',t));break;
 case 89:give('BG32_337');break;
 case 110:give('BG37_320');break;
 case 113:roll(s,p,pool(s,p,'元素'),m);break;
 case 115:{const empty=s.tribes.filter(r=>!tribe(b,r).length);discover(s,p,pool(s,p).filter(id=>empty.some(r=>BG.is(id,r))),m);break;}
 case 121:buff(t,0,(2+(p.round.spent||0))*m);break;
 case 123:discover(s,p,pool(s,p,'恶魔'),m,'r:demon');break;
 case 129:if(t)discover(s,p,pool(s,p,'机械'),m,'r:magnet',{uid:t.uid},'发现一个机械以磁力吸附');break;
 case 135:if(t&&destroy(s,p,t))discover(s,p,pool(s,p,'亡灵'),m);break;
 case 139:inc(f,'shop139',m);break;
 case 144:give('BG35_911');break;
 case 146:give('BG35_149');break;
 case 151:give('BG36_624');break;
 case 158:roll(s,p,evocations,m);break;
 case 171:buff(t,(6+(p.round.tavern||0))*m);break;
 case 178:if(tribe(others(p,u),'鱼人').length)discover(s,p,pool(s,p,'鱼人'),m);break;
 case 185:discover(s,p,spells(s,p),m);break;
 case 189:for(const q of team(s,p))shopUp(q,3*m,2*m);break;
 case 193:{const n=m*(1+countKw(b));boost(others(p,u),3*n,2*n);break;}
 case 195:for(const q of team(s,p))raise(q,m);break;
 case 196:give('BG28_168');break;
 case 198:roll(s,p,bounties,m);break;
 case 202:give(GEM+'_DivineShield');break;
 case 206:whelp(s,p,m);break;
 case 208:inc(f,'lowShop',5*m);boost(p.shop.filter(t=>isUnit(t)&&tier(t)<=3),5*m);break;
 case 223:for(const q of team(s,p))buff(q.god,4*m);break;
 case 227:give(keys[597]);break;
 case 235:gemStats(p,m);break;
 case 267:case 428:if(t){BG.golden(s,p,t);if(m>1){const v=pick(s,a.filter(x=>x!==t));if(v)BG.golden(s,p,v);}}break;
 case 269:shopUp(p,12*m);break;
 case 274:roll(s,p,pool(s,p,null,6),m);break;
 case 280:inc(f,'nextGold',m);break;
 case 342:roll(s,p,[GEM+'_Taunt',GEM+'_Reborn',GEM+'_DivineShield'],m);break;
 case 402:give('BG36_303');break;
 case 427:give('BG37_894');break;
 case 432:for(const x of others(p,u))BG.gem(s,p,x,2*m);break;
 case 439:give('BG37_311');break;
 case 607:{const a=s.players[p.lastEnemy]?.board;if(a?.length)each(m,()=>gain(s,p,BG.base(pick(s,a))));break;}
 case 615:if(u.data.taught)each(m,()=>BG.cast(s,p,u.data.taught));break;
 case 616:if(t)transform(s,u,t.id,false,t);break;
 default:switch(BG.base(u)){
  case 'WHELP_BLUE':roll(s,p,spells(s,p),m);break;
  case 'WHELP_RED':spellStats(p,m,0);break;
  case 'WHELP_BLACK':spellStats(p,0,m);break;
  case 'WHELP_GREEN':boost(tribe(others(p,u),'龙'),m,0);break;
  case 'WHELP_BRONZE':boost(tribe(others(p,u),'龙'),0,m);break;
  default:buddyCry(s,p,u,t);
 }
 }
}
function transform(s,u,id,keepStats,source){
 const v=source?JSON.parse(JSON.stringify(source)):BG.unit(s,id);
 if(keepStats){v.atk=u.atk;v.hp=u.hp;v.maxHp=u.maxHp;}
 v.uid=u.uid;v.copies=u.copies;
 Object.assign(u,v);mark(u);
}
function choose(s,p,ch,id){
 const {mode,data:d={}}=ch;
 const t=[...p.board,...p.shop,...p.hand].find(x=>x.uid===d.uid);
 const first=id===ch.ids[0],m=d.m||1;
 let u;
 switch(mode){
 case 'r:beast':if(t){buff(t,(first?1:4)*m,first?m:0);t[first?'reborn':'windfury']=true;}break;
 case 'r:boar':if(first)gemStats(p,m);else gain(s,p,GEM,4*m);break;
 case 'r:spell':spellStats(p,first?2*m:0,first?0:2*m);break;
 case 'r:magnet':u=BG.unit(s,id);if(t)magnet(s,p,u,t);break;
 case 'r:demon':u=BG.give(s,p,id);BG.hurt(s,p,tier(id));break;
 case 'r:crew':if(t)(t.data.crew||(t.data.crew=[])).push(id);break;
 case 'r:transform':if(t){transform(s,t,id,true);t.data.activated=s.turn;}return true;
 case 'r:guess':if(id===d.answer)gain(s,p,id,m);else BG.log(s,p,'对手的随从是'+rec(d.answer).name);return true;
 case 'r:dark':u=BG.unit(s,id);BGPowers.dark(s,p,u,d.gifts?.[id]);BG.give(s,p,u);break;
 case 'r:teach':{const fish=BG.unit(s,keys[615]);fish.data.taught=id;BG.give(s,p,fish);break;}
 default:return buddyChoice(s,p,ch,id,t);
 }
 if(!['r:beast','r:boar','r:spell'].includes(mode))BG.trigger(s,p,'discover',{u:u||BG.unit(s,id)});
 return true;
}
function active(s,p,u){
 if(!friend(p,u))return null;
 const i=ix(u),match=label(u).match(/发动[（(](\d+)[）)]/);
 if(!match&&i!==310)return null;
 const cost=Number(match?.[1]||0),f=others(p,u),all=f.concat(p.shop.filter(isUnit));
 let targets=null,reason='';
 switch(i){
 case 49:case 74:case 93:case 109:case 149:case 222:case 348:case 373:targets=p.hand;break;
 case 53:case 385:if(!p.shop.some(isUnit))reason='酒馆中没有随从';break;
 case 104:targets=tribe(f,'亡灵');break;
 case 105:targets=p.hand.filter(statsSpell);break;
 case 161:case 228:targets=all;break;
 case 166:targets=tribe(all,'亡灵');break;
 case 194:targets=f.filter(hasEnd);break;
 case 298:case 313:case 316:case 326:case 433:targets=f;break;
 case 317:if(!s.players[p.nextEnemy]?.board.length)reason='对手战队为空';break;
 case 325:targets=p.shop.filter(isUnit);break;
 case 346:targets=f.filter(x=>s.tribes.some(r=>BG.is(x,r)));break;
 case 390:if(!f.some(x=>!isTwist(x)))reason='没有可复制的随从';break;
 case 434:if(!p.hand.length)reason='没有手牌';break;
 case 441:targets=tribe(all,'恶魔');break;
 }
 if(u.data.activated===s.turn)reason='本回合已发动';
 else if(targets&&!targets.length)reason='没有可选目标';
 else if(cost>p.gold)reason='铸币不足';
 return {cost,targets,reason};
}
function activate(s,p,u,t){
 const i=ix(u),m=gold(u),a=active(s,p,u);
 // The controller may already have charged the cost before invoking this hook.
 if(!a||(a.reason&&a.reason!=='铸币不足')||(a.targets&&!a.targets.includes(t)))return false;
 u.data.activated=s.turn;
 const b=p.board,shop=p.shop,discard=()=>BG.discard(s,p,t);
 switch(i){
 case 49:discard();buff(p.god,2*m);break;
 case 53:each(m,()=>{const v=high(s,shop.filter(isUnit),'atk');if(v){shop.splice(shop.indexOf(v),1);BG.give(s,p,v);}});break;
 case 74:discard();gain(s,p,GEM,3*m);break;
 case 93:discard();roll(s,p,spells(s,p),m);break;
 case 104:if(destroy(s,p,t))BG.coins(p,2*m);break;
 case 105:inc(t.data,'spellBoost',3*m);break;
 case 109:case 348:discard();for(const x of tribe(b,'畸变怪').slice(0,m))if(i===109)BG.temp(x,'reborn');else x.reborn=true;break;
 case 149:discard();roll(s,p,pool(s,p,'畸变怪'),m);break;
 case 161:BG.gem(s,p,t,m*(2+countKw(b)));break;
 case 166:each(m,()=>BG.cast(s,p,'BG37_900',t));break;
 case 169:for(const v of shop)inc(v.data,'discount',m);break;
 case 194:each(m,()=>endEffect(s,p,t));break;
 case 222:{const list=[t,...neighbors(p.hand,t)];for(const x of list)if(p.hand.includes(x)){BG.discard(s,p,x);BG.coins(p,m);}break;}
 case 228:keyword(s,t,2*m,true);break;
 case 260:each(m,()=>BG.cast(s,p,'BG37_311'));break;
 case 273:p.round.bigBuy=m;break;
 case 298:if(destroy(s,p,t,true)){devour(s,p,u,t,m);BG.coins(p,3*m);}break;
 case 307:raise(p,m);break;
 case 310:{const list=twists(s,false,0).filter(id=>ix(id)!==310).map(id=>m===2?rec(id).gold||id:id);
  BG.choice(s,p,BG.sample(s,list,2),'选择变形目标','r:transform',{uid:u.uid});break;}
 case 313:absorb(u,t,m);copyKw(u,t);BG.sell(s,p,t);break;
 case 316:u.data.captured=JSON.parse(JSON.stringify(t));u.data.captured.copies=0;destroy(s,p,t);break;
 case 317:{const enemy=s.players[p.nextEnemy].board,answer=pick(s,enemy).id;
  const wrong=pool(s,p).filter(id=>!enemy.some(v=>BG.base(v)===id));
  BG.choice(s,p,BG.sample(s,[answer,...BG.sample(s,wrong,2)],3),'猜猜对手的随从','r:guess',{answer,m});break;}
 case 319:gain(s,p,'BG28_897',3*m);break;
 case 320:linked(s,p,spells(s,p),3*m,m);break;
 case 325:copyKw(u,t);devour(s,p,u,t,m);break;
 case 326:each(m,()=>{BG.cast(s,p,'BG28_814',u);BG.cast(s,p,'BG28_814',t);});break;
 case 339:for(const x of BG.sample(s,b,b.length).sort((a,b)=>a.atk-b.atk).slice(0,2))absorb(x,x,m);break;
 case 345:discover(s,p,twists(s,false,2),m);break;
 case 346:discover(s,p,pool(s,p).filter(id=>sameType(s,id,t)),m);break;
 case 352:discover(s,p,spells(s,p),m,'r:teach',{},'教会鱼人一个酒馆法术');break;
 case 360:each(5*m,()=>{const gem=BG.unit(s,GEM);gem.data.tavern=true;BG.give(s,p,gem);});break;
 case 373:discard();for(const x of b.slice())BG.gem(s,p,x,3*m);break;
 case 385:for(const x of shop.filter(isUnit))absorb(x,x,m);break;
 case 388:each(m,()=>BGPowers.prize(s,p,3));break;
 case 390:{const other=pick(s,others(p,u).filter(v=>!isTwist(v)));if(other)gain(s,p,BG.base(other),m);break;}
 case 399:discover(s,p,pool(s,p,'机械').filter(id=>/磁力/.test(label(id))),3*m);break;
 case 401:discover(s,p,pool(s,p,null,4).map(id=>rec(id).gold).filter(Boolean),m);break;
 case 429:{const r=BG.sample(s,s.tribes,s.tribes.length).sort((a,b)=>tribe(p.board,b).length-tribe(p.board,a).length)[0];
  discover(s,p,pool(s,p,r).filter(id=>tier(id)>=4),m,'r:dark');break;}
 case 432:for(const x of others(p,u))BG.gem(s,p,x,2*m);break;
 case 433:absorb(t,u,m);break;
 case 434:for(const x of p.hand.slice())if(p.hand.includes(x)){BG.discard(s,p,x);boost(b,3*m);}break;
 case 440:each(m,()=>{for(const v of b.slice())if(friend(p,v))endEffect(s,p,v);});break;
 case 441:buff(t,0,30*m);t.sturdy=true;break;
 case 442:discover(s,p,twists(s,true,2,true),m);break;
 default:delete u.data.activated;return false;
 }
 return true;
}
// An automatic spell or gem can itself target an automatic caster. Keep only
// the active chain here. A second independent spell in the same action is valid.
const processing=new Set();
function onceInChain(u,fn){
 if(processing.has(u))return;
 processing.add(u);try{fn();}finally{processing.delete(u);}
}
function craft(s,p,u){
 const id=({187:'BGDUO_120t',355:'BG34_Giant_035t',372:'BG34_Giant_324t'})[ix(u)];
 if(id){
  const spell=BG.unit(s,id);spell.data.crafted=true;spell.data.caster=u.uid;
  BG.give(s,p,spell);
 }
}
function onSell(s,p,u){
 const m=gold(u),i=ix(u),f=p.flags,g=u.data.growth||0;
 switch(i){
 case 19:gain(s,p,keys[599],m);break;
 case 23:gain(s,p,keys[600],m);break;
 case 27:roll(s,p,pool(s,p,'鱼人'),m);break;
 case 31:discover(s,p,pool(s,p,null,Math.min(7,1+g)),m);break;
 case 43:case 45:case 154:{
  const n=m*((i===154?2:1)+(f.pitch||0));
  boost(p.board,i===45?0:n,i===43?0:n);inc(f,'pitch',m);break;}
 case 44:{const mate=BG.mate(s,p);if(mate)BG.coins(mate,(1+g)*m);break;}
 case 46:spellStats(p,m);break;
 case 50:linked(s,p,spells(s,p),2*m,m);break;
 case 75:if(!u.data.passed&&BG.mate(s,p)){u.data.passed=true;gain(s,BG.mate(s,p),u);}break;
 case 107:BG.refresh(s,p);each(2*m,()=>{const x=extra(s,p,pick(s,bounties));if(x)x.data.discount=Math.max(0,rec(x).cost-1);});break;
 case 148:linked(s,p,pool(s,p,'畸变怪'),2*m,m);break;
 case 216:gain(s,p,'BG37_894',m);break;
 case 343:discover(s,p,pool(s,p,null,Math.min(7,2+g)),m,'r:dark');break;
 case 351:each(2*m,()=>{const x=BG.unit(s,keys[590]);x.atk=u.atk;x.hp=x.maxHp=u.hp;copyKw(x,u);BG.give(s,p,x);});break;
 case 364:roll(s,p,pool(s,p,null,7),(1+g)*m);break;
 default:buddySell(s,p,u);
 }
}
function extra(s,p,id){
 if(!id||p.shop.length>=7||s.stock?.[id]===0)return null;
 const v=BG.unit(s,id);
 if(s.stock?.[id]>0){v.copies=1;s.stock[id]--;}
 if(isUnit(v)){buff(v,p.flags.shopA||0,p.flags.shopH||0);decorate(s,p,v);}
 p.shop.push(v);return v;
}
function refresh(s,p){
 const f=p.flags,b=p.board,h=p.shop;
 const food=(f.food730>0?1:0)+(f.goldFood>0?1:0)+(f.nextFood||0);
 if(f.food730>0)f.food730--;if(f.goldFood>0)f.goldFood--;f.nextFood=0;
 each(food,()=>{
  const eater=pick(s,tribe(b,'恶魔'));
  if(!eater){extra(s,p,FOOD);return;}
  const v=BG.unit(s,FOOD);buff(v,f.shopA||0,f.shopH||0);decorate(s,p,v);
  devour(s,p,eater,v);
 });
 for(const u of b.slice()){
  const m=gold(u);
  switch(ix(u)){
  case 287:each(m,()=>extra(s,p,pick(s,spells(s,p))));break;
  case 301:each(m,()=>{const v=extra(s,p,pick(s,pool(s,p,'元素')));if(v)v.data.frozen=true;});break;
  case 302:each(m,()=>extra(s,p,pick(s,pool(s,p,'海盗'))));break;
  case 327:every(u,5,()=>{
   const list=h.filter(v=>isUnit(v)&&!v.golden&&rec(v).gold);
   for(const v of BG.sample(s,list,list.length).sort((a,b)=>tier(b)-tier(a)).slice(0,m))BG.golden(s,p,v);
  });break;
  case 422:each(2,()=>buff(extra(s,p,pick(s,pool(s,p,'恶魔'))),(11+(u.data.growth||0))*m));break;
  }
 }
 const minions=h.filter(isUnit);
 each(f.shop139||0,()=>buff(pick(s,minions),10));
 each(f.shop856||0,()=>buff(pick(s,minions),6));
}
function startEffect(s,p,u){
 const m=gold(u),i=ix(u),d=u.data;

 if(magCount(u,67))BG.coins(p,magCount(u,67));
 craft(s,p,u);
 switch(i){
 case 31:case 44:case 343:case 364:case 422:inc(d,'growth');break;
 case 57:for(const x of BG.sample(s,p.shop,2))inc(x.data,'discount',m);break;
 case 67:BG.coins(p,m);break;
 case 77:for(const q of team(s,p))BG.coins(q,m);break;
 case 284:if(d.survived)each(m,()=>BG.reward(s,p));delete d.survived;break;
 case 296:discover(s,p,pool(s,p,'海盗'),m,'r:crew',{uid:u.uid},'发现一位海盗船员');break;
 case 303:each(m,()=>BGPowers.wheel(s,p));break;
 case 316:delete d.captured;break;
 case 338:gain(s,p,buddyId(p),m);break;
 }
}
function endEffect(s,p,u){
 const b=p.board,m=gold(u),i=ix(u),g=u.data.growth||0,f=p.flags,mate=BG.mate(s,p);
 const repeats=(id,n=m,t)=>each(n,()=>BG.cast(s,p,id,t));
 if(u.data.echoA)buff(u,u.data.echoA,u.data.echoH);
 if(magCount(u,6))buff(u,0,magCount(u,6));
 switch(i){
 case 6:buff(u,0,m);break;
 case 10:buff(u,m);break;
 case 56:inc(f,'bcryDiscount',m);break;
 case 60:if(u.atk>=6)mission(u,1,()=>{raise(p,m);});break;
 case 72:if(mate)boost(mate.board,m,0);break;
 case 86:boost(neighbors(b,u),2*m*(1+b.filter(x=>x.golden).length),0);break;
 case 91:for(const q of team(s,p))roll(s,q,[...pool(s,q,null,1),...spells(s,q,1)],m);break;
 case 99:roll(s,p,evocations,m);break;
 case 134:buff(u,2*m);keyword(s,u,m);break;
 case 141:devour(s,p,u,high(s,p.shop.filter(isUnit)),m);break;
 case 143:gain(s,p,GEM+'_Reborn',m);break;
 case 157:whelp(s,p,m);break;
 case 182:boost(tribe(b,'龙'),(2+g)*m,(1+g)*m);inc(u.data,'growth');break;
 case 186:if(mate)for(const x of BG.sample(s,mate.board.filter(t=>!t.shield),m))x.shield=true;break;
 case 188:roll(s,p,spells(s,p),2*m);break;
 case 218:{const spell=p.hand.find(isSpell);if(spell){
  const a=BG.target(s,p,spell);
  each(m,()=>{const v=BG.unit(s,spell.id);v.data={...spell.data};delete v.data.link;BG.cast(s,p,v,a?.includes(u)?u:undefined);});
 }break;}
 case 224:{const n=m*(1+countKw(b));boost(tribe(b,'元素'),4*n,3*n);break;}
 case 231:boost(diverse(s,p),(4+g)*m,(3+g)*m);inc(u.data,'growth');break;
 case 237:for(const x of neighbors(b,u))if(hasCry(x))each(m,()=>BG.cry(s,p,x));break;
 case 239:inc(u.data,'growth');break;
 case 244:if(mate)for(const x of mate.board)BG.gem(s,mate,x,m);break;
 case 245:spellStats(p,m);break;
 case 253:for(const x of others(p,u))BG.gem(s,p,x,m*(1+countKw([u])));break;
 case 277:absorb(p.hand.find(isUnit),u,m);break;
 case 282:each(m,()=>{const x=BG.unit(s,keys[602]);x.atk=u.atk;x.hp=x.maxHp=u.hp;BG.summon(s,p,x);});break;
 case 305:roll(s,p,pool(s,p,null,p.tier),m);break;
 case 309:repeats('BG28_886');break;
 case 328:gain(s,p,keys[23],m);break;
 case 334:for(const x of tribe(neighbors(b,u),'机械'))repeats('BG36_624',m,x);break;
 case 353:whelp(s,p,m,true);break;
 case 357:repeats('BG28_169',2*m);break;
 case 362:buff(u,(2+(p.count.cry||0))*m);break;
 case 366:gain(s,p,'BG31_819',m);break;
 case 370:for(const x of b.slice())if(hasCry(x)&&friend(p,x))each(m,()=>BG.cry(s,p,x));break;
 case 414:boost(diverse(s,p),(3+(p.round.tavern||0))*m);break;
 case 423:boost(b,(1+g)*m);break;
 case 436:repeats('BG33_817',m*(1+b.filter(t=>t.shield).length));break;
 case 606:boost(diverse(s,p),4*m);break;
 default:buddyEnd(s,p,u);
 }
}
function selection(s,p,u,t){
 const i=ix(u),m=gold(u),mode=({79:'beast',83:'boar',88:'spell'})[i];
 if(!mode||i===79&&!t)return;
 const id=BG.base(u)+(m>1?'_G':'')+'t';
 BG.choice(s,p,[id,id+'2'],'抉择','r:'+mode,{m,uid:t?.uid});
}
function played(s,p,x){
 const {u,t,magnetic}=x;
 unlink(s,p,u);selection(s,p,u,t);craft(s,p,u);
 if(ix(u)===78)inc(p.count,'commanders');
 if(u.golden)inc(p.count,'playedGold');
 if(BG.is(u,'鱼人'))for(const v of p.hand)if(ix(v)===118)buff(v,6*gold(v));
 for(const v of p.board.slice()){
  if(v===u||!friend(p,v))continue;
  const m=gold(v),i=ix(v);
  switch(i){
  case 0:if(BG.is(u,'恶魔'))each(m,()=>{BG.hurt(s,p,1);buff(v,2);});break;
  case 42:if(!magnetic&&BG.is(u,'机械'))buff(u,3*m,m);break;
  case 217:every(v,3,()=>roll(s,p,spells(s,p,3),m));break;
  case 258:if(BG.is(u,'元素'))every(v,3,()=>absorb(v,high(s,p.shop.filter(isUnit)),m));break;
  case 260:if(BG.is(u,'龙'))delete v.data.activated;break;
  case 314:if(BG.is(u,'野猪人')){gain(s,p,GEM,m);BG.gem(s,p,v,m);}break;
  case 341:if(BG.is(u,'元素'))each(m,()=>BG.cast(s,p,pick(s,evocations),u));break;
  case 354:if(BG.is(u,'元素'))buff(v,m*inc(v.data,'growth'));break;
  case 392:if(rec(u).race?.includes('无类型'))inc(v.data,'growth');break;
  case 404:each(m,()=>{
   if(label(u).includes('亡语'))globalThis.BGFight?.rattle?.(s,p,u,p.board.indexOf(u));
   if(label(u).includes('进击'))globalThis.BGFight?.strike?.(s,p,u);
  });break;
  case 406:if(BG.is(u,'元素'))shopUp(p,6*m);break;
  case 410:if(BG.is(u,'鱼人'))boost([...p.hand.filter(isUnit),...p.board],3*m,2*m);break;
  case 412:if(BG.is(u,'亡灵'))inc(p.flags,'undeadA',5*m);break;
  case 421:if(!magnetic&&BG.is(u,'机械'))boost(tribe(p.board,'机械'),6*m);break;
  }
 }
}
function castEvent(s,p,x){
 const {u,t}=x,tavern=isSpell(u);
 unlink(s,p,u);
 for(const v of p.board.slice()){
  if(!friend(p,v))continue;
  const m=gold(v),i=ix(v),b=p.board;
  if(t===v)switch(i){
   case 100:mission(v,8,()=>gemStats(p,2*m));break;
   case 175:if(times(s,v,'skeletons',3))each(m,()=>BG.summon(s,p,keys[603],b.indexOf(v)+1));break;
   case 213:shopUp(p,m,2*m);break;
   case 259:case 262:onceInChain(v,()=>each(m,()=>BG.cast(s,p,i===259?'BG28_888':'BG33_817')));break;
   case 266:inc(p.flags,'beastA',3*m);inc(p.flags,'beastH',3*m);break;
   case 350:if(times(s,v,'slime',2))gain(s,p,keys[597],m);break;
  }
  if(i===214&&t&&BG.is(t,'鱼人'))boost(tribe([...p.hand,...b],'鱼人'),3*m,4*m);
  if(i===408)inc(v.data,'growth');
  if(!tavern)continue;
  switch(i){
  case 71:boost(b,m,0);break;
  case 190:elemUp(p,3*m);break;
  case 197:BG.hurt(s,p,1);boost(tribe(b,'恶魔'),m);break;
  case 242:each(m,()=>devour(s,p,pick(s,tribe(others(p,v),'恶魔')),pick(s,p.shop.filter(isUnit))));break;
  case 246:inc(v.data,'growth');break;
  case 250:boost(tribe(b,'海盗'),3*m,2*m);break;
  case 252:inc(p.flags,'undeadA',3*m);break;
  case 278:boost(b,3*m);buff(p.god,3*m);break;
  case 315:{const left=b[b.indexOf(t)-1];if(left)onceInChain(v,()=>each(m,()=>BG.cast(s,p,u.id,left)));break;}
  case 405:inc(p.flags,'nextFood',2*m);break;
  case 415:if(times(s,v,'copy',3))gain(s,p,u.id,m);break;
  }
 }
}
function discarded(s,p,u){
 const b=p.board;
 if(ix(u)===597){
  const n=inc(p.flags,'slime');
  boost(b,n+1,n);buff(p.god,n+1,n);
 }
 for(const v of b.slice()){
  const m=gold(v);
  switch(ix(v)){
  case 103:if(!isTwist(u)&&times(s,v,'sent',m))gain(s,BG.mate(s,p),BG.base(u));break;
  case 147:buff(v,4*m);buff(p.god,4*m);break;
  case 209:buff(p.god,inc(v.data,'growth')*m);break;
  case 212:boost(others(p,v),4*m);break;
  case 322:if(isUnit(u)){copyKw(v,u);absorb(v,u,m);}break;
  case 397:if(times(s,v,'returned',3*m)){
   const copy=JSON.parse(JSON.stringify(u));copy.uid=BG.unit(s,u.id).uid;copy.copies=0;delete copy.data.link;delete copy.data.stock;
   BG.give(s,p,copy);
  }break;
  }
 }
}
function trigger(s,p,event,x={}){
 const {u,t}=x,b=p.board,f=p.flags;
 const board=b.slice();
 if(f.buddyQuest)buddyProgress(s,p,event,x);
 switch(event){
 case 'start':for(const v of board)if(friend(p,v))startEffect(s,p,v);break;
 case 'end':{
  const n=1+Math.max(0,...board.filter(v=>ix(v)===233).map(gold))+count(p,450);
  for(const v of board)each(n,()=>{if(friend(p,v))endEffect(s,p,v);});
  for(const v of p.hand.slice())if(v.data.crafted)p.hand.splice(p.hand.indexOf(v),1);
  break;}
 case 'refresh':refresh(s,p);break;
 case 'after':f.lost=!!x.lost;if(x.lost)inc(p.count,'hurt',x.damage||0);break;
 case 'summon':
  if(ix(u)===39){inc(p.count,'automaton');u.data.autoCounted=true;}
  global(s,p,u);mark(u);break;
 case 'gain':global(s,p,u);break;
 case 'sell':onSell(s,p,u);break;
 case 'play':played(s,p,x);break;
 case 'spell':castEvent(s,p,x);break;
 case 'discard':discarded(s,p,u);break;
 case 'hurt':inc(p.count,'hurt',x.n);break;
 case 'buy':
  if(isSpell(u))f.spellDiscount=0;
  if(hasCry(u)&&f.bcryDiscount>0)f.bcryDiscount--;
  if(isUnit(u)&&p.round.bigBuy){buff(u,30);absorb(u,u,p.round.bigBuy);delete p.round.bigBuy;}
  break;
 case 'pass':
  unlink(s,p,u);
  if(ix(u)===76)buff(u,4*gold(u));
  for(const q of team(s,p))for(const v of q.board.slice()){
   if(ix(v)===9&&times(s,v,'firstPass'))buff(v,gold(v),2*gold(v));
   if(ix(v)===132)keyword(s,v,gold(v),true,['venom','taunt','shield']);
  }
  break;
 }
 if((event==='buy'||event==='discover')&&ix(u)===124)gain(s,BG.mate(s,p),BG.base(u),gold(u));
 for(const v of board){
  if(!friend(p,v))continue;
  const i=ix(v),m=gold(v),d=v.data;
  if((event==='play'||event==='spell'&&x.played)&&u!==v&&tier(u)>0){
   if(i===247&&tier(u)<=3)boost(tribe(b,'鱼人'),4*m);
   if(i===394)boost(b.filter(x=>tier(x)>=tier(u)),2*m);
   if(i===411&&tier(u)>=4)boost(tribe(b,'海盗'),5*m,4*m);
   if(i===423&&tier(u)<=3)inc(d,'growth');
  }
  switch(event){
  case 'buy':
   if(i===54)mission(v,5,()=>discover(s,p,pool(s,p,null,4),m));
   if(i===219&&x.cost<=2)boost(tribe(b,'海盗'),5*m);
   if(i===356)boost(tribe(b,'恶魔'),5*m);
   if(i===420&&BG.is(u,'元素'))absorb(v,u,m);
   break;
  case 'sell':
   if(i===255)inc(f,'nextFood',m);
   if(i===331&&tier(u)===2)roll(s,p,pool(s,p,null,1),m);
   if(i===371&&BG.is(u,'鱼人'))every(v,3,()=>spellStats(p,2*m,m));
   if(i===377&&BG.is(u,'元素'))every(v,5,()=>roll(s,p,pool(s,p,'元素'),m));
   if(i===613&&BG.is(u,'元素'))absorb(v,u,m);
   break;
  case 'discover':if(i===257)boost(tribe(others(p,v),'海盗'),(2+(p.count.playedGold||0))*m);break;
  case 'gain':
   if(i===66)each(m,()=>buff(pick(s,tribe(others(p,v),'海盗')),2));
   if(i===256)buff(p.god,5*m);
   if(i===344)mission(v,15,()=>spellStats(p,5*m));
   if(i===418)boost(tribe(b,'海盗'),2*m,3*m);
   if(i===614&&BG.is(u,'海盗'))every(v,4,()=>{raise(p,m);});
   break;
  case 'spend':
   if(i===120)every(v,5,()=>boost(tribe(b,'海盗'),3*m,m),x.n);
   if(i===162)every(v,5,()=>keyword(s,v,m,true),x.n);
   if(i===203)every(v,7,()=>each(m,()=>BG.cast(s,p,'BG34_444')),x.n);
   if(i===248)every(v,10,()=>roll(s,p,bounties,m),x.n);
   if(i===386)every(v,5,()=>{for(const q of tribe(b,'野猪人'))BG.gem(s,p,q,m);},x.n);
   if(i===409)every(v,7,()=>shopUp(p,4*m),x.n);
   break;
  case 'summon':
   if(v===u)break;
   if(i===102&&BG.is(u,'畸变怪')){buff(v,2*m,m);buff(p.god,2*m,m);}
   if(i===191&&BG.is(u,'亡灵'))buff(v,3*m);
   if(i===210&&BG.is(u,'野兽')){buff(u,(3+(d.growth||0))*m,0);inc(d,'growth');}
   if(i===221&&BG.is(u,'畸变怪'))buff(u,(3+(p.count.discard||0))*m,0);
   if(i===408&&BG.is(u,'野兽'))buff(u,(4+(d.growth||0))*m);
   break;
  case 'overflow':
   if(i===163)buff(high(s,b),12*m);
   if(i===191&&BG.is(u,'亡灵'))buff(v,9*m);
   if(i===240)boost(b,3*m,2*m);
   break;
  case 'cry':if(i===179)boost(tribe(b,'龙'),3*m);break;
  case 'hurt':
   if([35,136,295,368,460].includes(i))x.rewind=true;
   if(i===35)buff(v,0,2*m);
   if(i===136){inc(p.round,'shopBoost',m);boost(p.shop.filter(isUnit),m);}
   if(i===239)boost(tribe(b,'恶魔'),(2+(d.growth||0))*m);
   if(i===295)boost(tribe(b,'恶魔'),0,m);
   if(i===368)inc(f,'spellDiscount',m);
   if(i===460)buff(v,x.n*m);
   break;
  case 'magnet':
   if(i===42&&BG.is(u,'机械'))buff(t,3*m,m);
   if(i===160)inc(d,'growth');
   if(i===205)boost(b,5*m);
   if(i===268&&v!==t)each(m,()=>magnet(s,p,u,v,true));
   if(i===312&&v===t&&BG.is(u,'机械'))mission(v,3,()=>absorb(v,v,m));
   if(i===421&&BG.is(u,'机械'))boost(tribe(b,'机械'),6*m);
   break;
  case 'keyword':
   if(i===108)buff(v,3*m,4*m);
   if(i===170)mission(v,8,()=>gain(s,p,keys[594],m));
   if(i===220)for(const q of others(p,v))BG.gem(s,p,q,2*m);
   if(i===264)boost(b,6*m);
   break;
  case 'gem':
   if(i===126&&v===t)onceInChain(v,()=>{const q=pick(s,others(p,v));if(q)BG.gem(s,p,q,m);});
   if(i===431&&t&&times(s,v,'sturdy',3*m))BG.temp(t,'sturdy');
   break;
  case 'eat':if(i===419)absorb(v,t,m);break;
  }
  if(i>=446&&i<=557)buddyEvent(s,p,event,x,v);
 }
 if(event==='play')(p.round.history??=[]).push(BG.base(u));
 if(event==='sell'&&u.data.hats&&b.length){
  const v=pick(s,b);buff(v,u.data.hats);inc(v.data,'hats',u.data.hats);
 }
}
// Buddies can enter solo runs through special rewards. Interactions with the
// hero power itself are handled by BGPowers.
function buddyTargets(s,p,u){
 switch(ix(u)){
 case 500:return others(p,u).filter(t=>!t.golden&&/亡语[，：]/.test(label(t)));
 case 529:return others(p,u);
 case 537:return others(p,u).filter(t=>!t.golden&&rec(t).category==='伙伴');
 case 551:return p.shop.filter(isUnit);
 default:return null;
 }
}
function buddyCry(s,p,u,t){
 const m=gold(u);
 switch(ix(u)){
 case 448:case 480:{
  const fish=ix(u)===480;
  for(const v of p.shop.slice()){
   if(fish&&!isUnit(v))continue;
   const level=Math.min(7,tier(v)+(fish?0:m));
   const id=pick(s,isUnit(v)?pool(s,p,fish?'鱼人':null,level):spells(s,p,Math.min(6,level)));
   if(id){BG.release(s,v);transform(s,v,id,false);decorate(s,p,v);}
  }break;}
 case 456:roll(s,p,bounties,m);break;
 case 459:roll(s,p,pool(s,p).filter(hasCry),m);break;
 case 462:discover(s,p,pool(s,p,null,Math.min(7,p.tier+1)),m);break;
 case 473:inc(p.heroData,'explorerDiscount',2*m);break;
 case 486:inc(p.heroData,'goldenNext',m);break;
 case 500:case 537:if(t)BG.golden(s,p,t);break;
 case 503:case 528:{
  for(const v of p.shop)BG.release(s,v);p.shop=[];
  if(ix(u)===503)for(let k=1;k<=6;k++)extra(s,p,pick(s,pool(s,p,null,k)));
  else for(const q of s.players)if(q!==p&&!q.out&&q.board.length){
   const top=Math.max(...q.board.map(tier)),v=pick(s,q.board.filter(x=>tier(x)===top));
   if(v)extra(s,p,BG.base(v));
  }
  BG.trigger(s,p,'refresh',{});break;}
 case 524:for(const k of [1,3,5])roll(s,p,pool(s,p,null,k),m);break;
 case 529:if(t){
  const a=neighbors(p.board,t),atk=t.atk*m,h=t.hp*m;
  if(BG.sell(s,p,t))a.forEach((x,i)=>buff(x,Math.floor((atk+i)/a.length),Math.floor((h+i)/a.length)));
 }break;
 case 550:discover(s,p,spells(s,p,6).filter(id=>rec(id).cost>=3),m);break;
 case 551:if(t)transform(s,u,t.id,false,t);break;
 }
}
function buddyId(p){
 return p&&(rec(p.power)?.related?.find(k=>rec(k)?.category==='伙伴')||rec(p.hero+'_Buddy')?.id);
}
const buddyGoals={'邀请宾客':6,'采集指纹':12,'集合列队':8,'追查钱财':25,'反抗威权':28,'注满坩埚':6};
function buddyProgress(s,p,event,x){
 const q=p.flags.buddyQuest;
 if(!q)return;
 switch(rec(q.id).name){
 case '邀请宾客':if(event==='buy'&&isUnit(x.u))q.progress++;break;
 case '采集指纹':if(event==='gain')q.progress++;break;
 case '集合列队':if(event==='summon')q.progress++;break;
 case '追查钱财':if(event==='spend')q.progress+=x.n;break;
 case '反抗威权':q.progress=p.board.reduce((n,v)=>n+v.atk,0);break;
 case '注满坩埚':if(event==='spell')q.progress++;break;
 }
 if(q.progress>=q.goal){
  delete p.flags.buddyQuest;BG.coins(p,q.amount);BG.log(s,p,'完成'+rec(q.id).name+'，获得'+q.amount+'枚铸币');
 }
}
function buddySell(s,p,u){
 const m=gold(u);
 switch(ix(u)){
 case 469:boost(p.board,(1+(u.data.growth||0))*m);break;
 case 471:gain(s,p,buddyId(p),m);break;
 case 489:p.used=false;break;
 case 498:{const list=[...p.board,...p.hand.filter(isUnit)].map(BG.base);
  discover(s,p,list.filter(id=>list.filter(k=>k===id).length===1),m);break;}
 case 501:each(m,()=>BGPowers.prize(s,p,Math.min(4,1+Math.floor(s.turn/4))));break;
 case 530:{
  const ids=BG.sample(s,BG.all.filter(c=>c.section==='任务'&&buddyGoals[c.name]).map(c=>c.id),3);
  const labels=Object.fromEntries(ids.map(id=>[id,label(id).replace('0',String(buddyGoals[rec(id).name]))]));
  BG.choice(s,p,ids,'完成任务获得'+(8*m)+'枚铸币','r:quest',{m,labels});break;
 }
 case 555:discover(s,p,keys.slice(578,587),m,'r:zerg');break;
 }
}
function buddyChoice(s,p,ch,id){
 switch(ch.mode){
 case 'r:zerg':{const t=BG.unit(s,id);t.atk=t.hp=t.maxHp=6;t.data.static=true;BG.give(s,p,t);break;}
 case 'r:quest':p.flags.buddyQuest={id,amount:8*ch.data.m,progress:0,goal:buddyGoals[rec(id).name]};break;
 default:return false;
 }
 return true;
}
function buddyEnd(s,p,u){
 const b=p.board,m=gold(u),left=b[b.indexOf(u)-1];
 switch(ix(u)){
 case 449:raise(p,m);break;
 case 454:for(const t of BG.sample(s,b.filter(v=>tier(v)===3),m))absorb(t,u);break;
 case 461:for(const t of BG.sample(s,p.shop.filter(v=>isUnit(v)&&(v.data.frozen||p.frozen)&&!v.golden),m))BG.golden(s,p,t);break;
 case 465:buff(left,0,(1+Math.max(0,30-p.hp))*m);break;
 case 487:buff(pick(s,b.filter(v=>v.golden)),5*m);break;
 case 493:roll(s,p,pool(s,p,null,p.tier),m);break;
 case 494:roll(s,p,spells(s,p).filter(statsSpell),m*2);break;
 case 511:each(m,()=>inc(p.heroData,pick(s,['line','off','def'])));break;
 case 521:buff(b[0],10*m,0);break;
 case 522:buff(b.at(-1),0,10*m);break;
 case 535:every(u,3-m,()=>{if(p.hand.length)gain(s,p,BG.base(p.hand[0]));});break;
 case 538:if(left){
  const id=pick(s,pool(s,p,null,Math.min(7,tier(left)+m)));if(id)transform(s,left,id,false);
 }break;
 case 548:roll(s,p,[COIN,GEM,'BG28_897','BG28_168'],m);break;
 }
}
function buddyEvent(s,p,event,{u,t,cost},v){
 const m=gold(v),i=ix(v),b=p.board,d=v.data;
 switch(event){
 case 'start':
  if(i===466)each(m,()=>BGPowers.wheel(s,p));
  if(i===476)inc(p,'free',m*2);
  if(i===477)gain(s,p,buddyId(s.players[p.lastEnemy]),m);
  if(i===490){
   const q=s.players.filter(x=>x!==p&&!x.out&&x.board.length).sort((a,b)=>a.hp-b.hp)[0];
   if(q)each(m,()=>gain(s,p,BG.base(pick(s,q.board))));
  }
  if(i===509)gain(s,p,buddyId(p),m);
  if(i===516)gain(s,p,buddyId(s.players[p.nextEnemy]),m);
  if(i===539)d.health=!d.health;
  if(i===542)discover(s,p,pool(s,p,null,p.tier),m);
  if(i===543)discover(s,p,spells(s,p,p.tier),m);
  if(i===544)each(m,()=>discover(s,p,spells(s,p,1+BG.rand(s,6))));
  break;
 case 'power':
  if(i===453)boost(b.filter(q=>q.shield),2*m,0);
  if(i===539&&isUnit(t))buff(t,d.health?0:Math.floor(v.atk*m/2),d.health?Math.floor(v.hp*m/2):0);
  break;
 case 'refresh':
  if(i===479)buff(v,tribe(p.shop,'龙').length*m);
  if(i===484)each(m,()=>extra(s,p,pick(s,pool(s,p,null,Math.min(7,p.tier+1)))));
  if(i===496)each(m,()=>{const x=extra(s,p,pick(s,pool(s,p,'元素')));if(x)x.data.frozen=true;});
  if(i===536)each(m,()=>extra(s,p,pick(s,pool(s,p,'海盗'))));
  break;
 case 'summon':
  if(v!==u&&i===479&&BG.is(u,'龙'))buff(v,m);
  if(v!==u&&i===499&&tier(u)===p.tier)boost(b,m);
  if(i===525&&rec(u).name.includes('雏龙'))buff(v,2*m);
  break;
 case 'buy':
  if(i===446)buff(v,2*m);
  if(i===506&&isUnit(u))buff(v,Math.floor(u.atk*m/2),Math.floor(u.hp*m/2));
  if(i===512){inc(p.round,'shopBoost',2*m);boost(p.shop.filter(isUnit),2*m);}
  if(i===531&&isUnit(u))buff(v,countKw([u])*3*m);
  if(i===546&&isUnit(u)&&(d.progress||0)<9){roll(s,p,spells(s,p,tier(u)),m);inc(d,'progress');}
  if(i===552&&cost===0&&isSpell(u))gain(s,p,u.id,m);
  break;
 case 'play':
  if(v!==u&&i===491&&p.round.history?.includes(BG.base(u)))boost(b,p.tier*m);
  if(v!==u&&i===505&&u.atk<v.atk)buff(u,m*inc(d,'growth'));
  if(v!==u&&i===523&&BG.is(u,'机械'))buff(v,3*m);
  break;
 case 'gain':
  if(i===507&&u.id.startsWith(GEM))onceInChain(v,()=>gain(s,p,u.id,m));break;
 case 'discover':if(i===497&&isUnit(u))buff(u,(1+inc(d,'growth'))*m);break;
 case 'sell':
  if(i===467){buff(v,2*m);inc(d,'hats',2*m);}
  break;
 case 'spell':
  if(i===469)every(v,2,()=>inc(d,'growth'));
  if(i===492&&u.id===COIN)BG.coins(p,m);
  if(i===545&&isSpell(u)&&times(s,v,'repeat'))gain(s,p,u.id,m);
  if(i===553&&isSpell(u))every(v,2,()=>roll(s,p,BG.all.filter(c=>c.section==='战列巡航舰与升级'&&!isUnit(c.id)).map(c=>c.id),m));
  break;
 }
}
function raise(p,n){p.maxGold+=n;inc(p.flags,'cap',n);}
return {trigger,cry,targets,active,activate,choose,decorate,global,sync,magnet,price,healthRefresh,casts,aura,chest,endEffect};
})();
