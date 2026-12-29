// Exercise the production bundle in isolation. Browser captures go to a
// scratch directory so a regression run cannot overwrite board evidence.
import { createServer, preview } from 'vite'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { progress } from './verify-progress.mjs'

const receipt = progress()

const scratch = await mkdtemp(join(tmpdir(), 'tea-verify-'))
const failures = []
async function run(name, args, cwd = scratch, url) {
  const step = receipt?.(name, args)
  if (step?.passed) {
    console.log('已验证', name)
    return
  }
  const start = performance.now()
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, TEA_TEST_URL: url },
  })
  let tail = ''
  for (const output of [child.stdout, child.stderr])
    output.on('data', (chunk) => {
      tail = (tail + chunk).slice(-4000)
    })
  const [code, signal] = await once(child, 'close')
  if (code === 0) step?.done()
  console.log(
    code === 0 ? '通过' : '失败',
    name,
    Math.round((performance.now() - start) / 1000) + 's',
  )
  if (code !== 0) {
    failures.push(name)
    console.error(signal ?? code, tail)
  }
}
let server
try {
  await run('规则与多日经营', ['--test'], process.cwd())
  await run('百杯六种补袋路线与跨日结余', ['tools/sim/compare-bags.mjs', '--physical'], process.cwd())
  await run('百杯双席逐帧还原与中途重连', ['tools/sim/load-crew-sync.mjs'], process.cwd())
  await run('双席三十日营业和滚动账本同步', ['tools/sim/load-crew-month.mjs'], process.cwd())
  for (const fps of [30, 60, 200])
    for (const spin of [[], ['--turn'], ['--reverse']])
      await run(
        '双手取放与转身 ' + fps + ' 帧 ' + spin.join(' '),
        ['tests/browser/check-crossing.mjs', '--fps=' + fps, ...spin],
        process.cwd(),
      )
  await run(
    '低帧率斜侧交叉放杯',
    ['tests/browser/check-crossing.mjs', '--wide', '--reverse', '--fps=30'],
    process.cwd(),
  )
  await run('单双人过道跟单与碰撞', ['tests/browser/check-aisle-guide.mjs'], process.cwd())
  await run(
    '固定工位模型与主机判距',
    ['tests/browser/check-station-bounds.mjs'],
    process.cwd(),
  )
  await run('拼桌与原预订并发二十杯跟单到收班', ['tests/browser/check-table-walk.mjs', '16'], process.cwd())
  await import('./build-shop.mjs')
  server = await preview({
    preview: { host: '127.0.0.1', port: 0, open: false },
  })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  const checks = [
    ['单文件主机存档恢复和端口占用', 'check-host'],
    ['单机导出、二号位接班、单机载回', 'check-shift'],
    ['单文件双人店交接重启', 'check-coop', '--portable'],
    ['员工手煮珍珠、搅拌中途读档和拌糖', 'check-staff-pot'],
    ['双人三笔散单阀下接力与接班', 'check-coop', '--crew-rush'],
    ['双人百杯末袋交接', 'check-coop', '--crew-group'],
    ['双人关店清台、洗设备和暂离接班', 'check-coop', '--crew-close'],
    ['双人延迟取还抹布与重连', 'check-coop', '--cloth-lag'],
    ['两席雇人、重复派工与清运交杯', 'check-coop', '--crew'],
    ['双人隔夜开早订货、暂缓和烧水', 'check-coop', '--crew-reopen'],
    ['双向延迟下开早订货与烧水', 'check-coop', '--crew-reopen', '--jitter'],
    ['双向延迟下接力洗筐与收货防误购', 'check-coop', '--citrus', '--jitter'],
    ['双向延迟下百杯尾袋与收款', 'check-coop', '--shared-bag', '--jitter'],
    ['年会签卷后面三张混单，二号位先收奶', 'check-coop', '--mixed-opening'],
    ['双人散单间隙备奶与干珠', 'check-coop', '--crew-supply'],
    ['双人前台做茶、后档拆箱切半锅并搅拌', 'check-coop', '--crew-pot'],
    ['双人分装锅底、清锅续煮与原批次核对', 'check-coop', '--crew-reserve'],
    ['百杯中途散单插队和双人换杯', 'check-coop', '--crew-interrupted'],
    ['首杯阀下交接与暂离接手', 'check-coop', '--opening-pass'],
    ['双人首日开早分工与暂离接手', 'check-coop', '--opening-lanes'],
    ['两席共用小禾煮珠与热水', 'check-coop', '--pot-duty'],
    ['靠墙侧身递杯', 'check-coop', '--wall-pass'],
    ['四杯错身与双肘连贯性', 'check-coop', '--crossing'],
    ['斜站双席递杯位置与间距', 'check-coop', '--meeting'],
    ['百杯混单隔号递签、接摞排杯与回传杯盖', 'check-coop', '--row-relay'],
    ['双壶递接与接手续倒', 'check-coop', '--jug-relay'],
    ['空格双手换糖与当面递瓶', 'check-coop', '--bottle-pass'],
    ['右递左接卷膜后上机', 'check-coop', '--roll-pass'],
    ['蓝带袋和整包杯换手', 'check-coop', '--parcels'],
    ['搭档双向递接余量干珠盒', 'check-coop', '--dry-pass'],
    ['运动会代订干珠、搬盒读档和补架', 'check-staff-dry'],
    ['小禾排过期茶、读档补新茶和送渣', 'check-staff-tea'],
    ['手阀交付偏差和校庆末袋排茶', 'check-tap-account'],
    ['跨日坏杯、双手回收与洗手', 'check-scrap'],
    ['两席取杯与阿满分摊清场', 'check-coop', '--staff-scrap'],
    ['瓜台隔层提冰、装冰与读档', 'check-fruit-cooling'],
    ['阿满瓜台派工、撤回和提桶读档', 'check-staff-cooling'],
    ['双席共享阿满保冷派工和隔层余期', 'check-coop', '--staff-cooling'],
    ['预订烧水设定、重载与恢复', 'check-water-limit'],
    ['双手领杯袋读档与装架核价', 'check-parcel-quote'],
    ['玩家留一摞散袋，阿满整订补空架', 'check-bag-dock', '--relay'],
    ['百杯预付袋余量与日结成本', 'check-bag-bill', '--load'],
    ['运动会叠年会的原料和空杯预算', 'check-shortage'],
    ['运动会叠送餐车的交付风险和拆单', 'check-shortage', '--van'],
    ['开早柠檬单连杯材差额', 'check-shortage', '--lemon'],
    ['双杯交接与反手取回', 'check-transfer'],
    ['单杯归架与回收口取放', 'check-return-motion'],
    ['窗口准时接茶与久等对照', 'check-guest-expression'],
    ['团单窗口连递两杯并读档', 'check-guest-relay'],
    ['团单两袋按核单顺序取走', 'check-bulk-pickup'],
    ['退杯从袋内抽出、回收及次日翻账', 'check-cup-waste'],
    ['分茶壶沿冰缓倒与中途恢复', 'check-layer-jug'],
    ['散杯补货与五种空台双取放', 'check-worktop'],
    ['空台交接双杯、前后场取杯中读档', 'check-bench-shift'],
    ['完整开早、交付、读档、跨日和批量操作', 'check'],
    ['短按对位与长按绕过候单店员', 'check-staff-passing'],
    ['双手举杯、分层与破珠辨认、放回杯垫', 'check-cup-look'],
    ['存档移交与恢复', 'check-saves'],
    ['试做首杯分段对照、重练与回店续存', 'check-practice'],
    ['手动红阀按住接茶、细流补茶和暂停松手', 'check-tap-hold'],
    ['接茶超量、原位重练、茶量对比和回店', 'check-pour-practice'],
    ['离线启动和存档', 'check-offline'],
    ['开店首屏与键盘进店', 'check-entry'],
    ['两席真实鼠标锁定与复工', 'check-crew-entry'],
    ['两席备份恢复与写盘重试', 'check-crew-entry', '--recovery'],
    ['联机首包超时、旧席位核对与复工', 'check-crew-entry', '--contest'],
    ['两席四手同时分茶', 'check-four'],
    ['新店原地转头、手动拆箱和瞄准距离', 'check-glance'],
    ['窄屏与桌面从开箱到首杯的视线', 'check-sightlines'],
    ['首杯回复和预订牌在三种窗口与三个站位的可读性', 'check-office-sight'],
    ['离线旧写入、试做隔离与返回时恢复', 'check-file-recovery'],
    ['双杯隔夜回收、重载与洗手', 'check-two-scraps'],
    ['搭档双杯回收与双端账目', 'check-coop', '--two-scraps'],
    ['杯排外起扫与去冰杯扣盖', 'check-ice-pass'],
    ['延迟双手从排外按签扫冰盖', 'check-coop', '--ice-pass', '--outside', '--guard-lids', '--right-ice'],
    ['下锅到弃珠的当班与七日账', 'check-pearl-loss'],
    ['首杯引导从封条、读档到次日', 'check-guide', '--first-only'],
    ['跟单转向、搬箱与清洁收班', 'check-guide', '--first-only', '--turns', '--hold'],
    ['柠檬牌挡住烧水开关，斜角读档和转头', 'check-angle'],
    ['客退首杯重做回原袋', 'check-repack'],
    ['联机尾袋装取和交齐百杯', 'check-coop', '--held-exchange'],
    ['联机回收延迟连点', 'check-coop', '--bin-delay'],
    ['小禾按单订瓜和撤派', 'check-melon-orders'],
    ['总部实操课与离线播放', 'check-school'],
    ['双珠接多，分流余茶与混料补做', 'check-tap-double'],
    ['首杯超量查课、补做与跨日', 'check-tap-retry'],
    ['开早备料并行对照', 'check-opening'],
    ['改菜单开早、纯茶首杯与首赌试算', 'check-opening-choice'],
    ['手册与工位交接', 'check-handbook'],
    ['拆设备外箱与纸板回收', 'check-unpack'],
    ['前后调台与制冰对接', 'check-depth'],
    ['动线屏区分绕行和缺冰', 'check-ice-route'],
    ['阿满工位用时、路程和受阻对照', 'check-badge-work'],
    ['订单屏固定合算、跨页读档和取消', 'check-queue-prep'],
    ['小禾工牌按目的地复盘', 'check-prep-motion'],
    ['手环两段路程', 'check-station-walk'],
    ['手环交接记录', 'check-station-walk', '--pickups'],
    ['街坊错峰、读档与开门锁时', 'check-stagger'],
    ['签机移轨后还盆与取签', 'check-printer-rail'],
    ['冰台横移与读档', 'check-slide'],
    ['备桶下放、洗篮和接壶并行后读档', 'check-reserve'],
    ['两席下放中各取一篮', 'check-coop', '--baskets'],
    ['备桶换批不接旧排茶', 'check-coop', '--drain-race'],
    ['休息消息丢失后释放席位与停表', 'check-coop', '--lost-break'],
    ['下行静默后停止操作', 'check-coop', '--downlink'],
    ['上行延迟、搭档关阀与双手持杯断流返岗', 'check-coop', '--portable', '--uplink', '--wire-cut'],
    ['页面失联、搭档接班、停表与重连', 'check-coop', '--silent'],
    ['搭档离线后原位接班、归队与交杯', 'check-coop', '--relief'],
    ['后门挡箱、掉线搬箱与原位重连避让', 'check-coop', '--dock-leave'],
    ['双人搬台与转身', 'check-coop', '--carry'],
    ['联机画面中断与搭档接班', 'check-coop', '--carry', '--graphics'],
    ['店员绕行与备用冰源', 'check-relocate'],
    ['九天经营回访试算、授匾及重开门', 'check-neighborhood'],
    ['回访第二天买屏后再卖一杯保住匾', 'check-visit-spend'],
    ['挂匾酒后按复购拼桌、分袋与核账', 'check-table'],
    ['售罄后恢复', 'check-sold-out'],
    ['首日赌约', 'check-first-bet', '--seed', '17'],
    ['免锁转身与键盘双手赢首赌', 'check-first-bet', '--free-look'],
    ['锁鼠与免锁两席复工', 'check-crew-entry', '--free-look'],
    ['百杯购机、待退款与当班试算', 'check-finance'],
    ['双手端杯喊清运与复位', 'check-collection'],
    ['六日清运分工与百杯回访', 'check-cleanup-win'],
    ['手中倒茶与回调', 'check-hand-pour'],
    ['双手分茶与换杯停流', 'check-twin-pour'],
    ['后机双口按签加冰', 'check-twin-ice'],
    ['扩容仓收班夜补与次日首桶', 'check-ice-bank'],
    ['退冰分仓、洗槽中途恢复', 'check-ice-return'],
    ['主桶换过期茶与消毒中途恢复', 'check-tank-wash'],
    ['弃茶来源与七日账', 'check-tea-loss'],
    ['四杯预订双手接力与前台对照', 'check-twin-route'],
    ['双手洗净与出水反馈', 'check-hand-basin'],
    ['阿满临时清运后洗手', 'check-staff-cleanup'],
    ['双手擦台、湿布读档与镜头接触', 'check-towel'],
    ['小禾停单擦台、换布与途中读档', 'check-wipe'],
    ['小禾接单间隙擦台与途中读档', 'check-wipe', '--idle'],
    ['小禾擦台后换拖把、洗手与途中读档', 'check-wipe', '--floor'],
    ['奶缸自动冲洗后启动消毒、排水读档', 'check-jar'],
    ['隔层冰袋、持袋读档与上架', 'check-cold-liner'],
    ['挡住制冰机时侧身伸手与读档', 'check-bag-crossing'],
    ['八勺预订分锅、分装读档与续锅', 'check-pearl-batch'],
    ['两勺珍珠冰沙、接料读档和菜单上下架', 'check-pearl-velvet', '--ice'],
    ['珍珠绵瓜、接料读档和菜单上下架', 'check-pearl-velvet'],
    ['珍珠西瓜两种收尾与设计部四杯约拍', 'check-pearl-melon'],
    ['复秤样杯带教、揭盖读档与四杯交付', 'check-milk-recheck'],
    ['阿满一次抽杯补珠奶冰、舀取中读档', 'check-combined-repair'],
    ['样杯教学、热垫补珠与舀到一半读档', 'check-staff-pearls'],
    ['百杯夹散单、提前订奶与读档', 'check-early-milk'],
    ['小禾双手收奶与途中恢复', 'check-milk-run'],
    ['订奶牌派工、在途读档与停订收货', 'check-crew-milk'],
    ['两席同时按旧班单分头续聘', 'check-coop', '--roster'],
    ['跨日查分工与续聘两人', 'check-roster'],
    ['三天复购到第四天双手贴签交付老秦预订', 'check-booking', '--paired'],
    ['混合预订双手接力、持杯读档与并行封杯', 'check-booking-relay'],
    ['读秤抢救尾单与超时留单', 'check-deadline-readings'],
    ['预订交付压力与快档限流', 'check-deadline'],
    ['阿满取空瓶换货和归架', 'check-bottle-motion', '--exchange'],
    ['校庆好评后的撤场百杯和余签换糖', 'check-strike'],
    ['备料屏近一分钟交付与限流预警', 'check-delivery-window'],
    ['团单退款、欠款与跨日恢复', 'check-cash'],
    ['四天开早、预约取件与百杯认输连麦', 'check-close-call'],
    ['八日经营与梁叔跟班', 'check-first-slip'],
    ['首日试算与日结', 'check-live-account'],
    ['手环交杯后读档、试算与收尾路程', 'check-after-sale'],
    ['双手持杯连捣', 'check-grip-rod'],
    ['瓜勺到期、侧槽送洗和续洗', 'check-scoop-wash'],
    ['捣棒排液、移杯与清台', 'check-splash'],
    ['高冰杯飞冰、读档融水和清台', 'check-splash', '--ice'],
    ['送餐车撤单后双手回收与退款', 'check-departure'],
    ['撤单空杯揭签跨日', 'check-departure', '--blanks'],
    ['送餐组转介、拆单与去冰出签', 'check-office', '--catering'],
    ['小叶失约、回访试喝与再次约单', 'check-office-reply'],
    ['整批包装在途、日结和次日耗用', 'check-packaging'],
    ['计件器从安装到周账', 'check-machine-log'],
    ['阿满备冰袋、接杯架与保冷交付复盘', 'check-cold-account'],
    ['洗棒动线与双路清洗', 'check-rod-wash'],
    ['主备桶同催与珍珠锅补搅', 'check-brew-alert', '--pot'],
    ['珍珠锅手动提篮、自动沥水与拌糖读档', 'check-stirrer'],
    ['鲜奶轮转、旧档与寄售结算', 'check-milk-lots'],
    ['小盒奶双手收货和开盒', 'check-small-milk'],
    ['双人订奶判距和当面交接', 'check-coop', '--small-milk'],
    ['百杯第47杯端杯让路与第93杯排尾茶', 'check-bar-shift'],
    ['连续跟单替阿满补奶糖，手压、扫码和连打', 'check-share-dairy'],
    ['双手按签接奶补糖与交叠读档', 'check-paired-dose'],
    ['阿满换糖开奶后连打两杯，核对计件', 'check-staff-dairy', '--syrup'],
    ['阿满双杯从侧面交付', 'check-staff-dairy', '--pair'],
    ['出餐口堵住后让路交付', 'check-staff-dairy', '--pair', '--block'],
    ['双抽杯、纸卷双贴与读档', 'check-pair-label'],
    ['搭档连发奶糖与重复请求', 'check-coop', '--paired-dose'],
    ['搭档在选签夹双贴', 'check-coop', '--paired-labels'],
    ['双席清袋，补回百张签卷', 'check-coop', '--waste-run'],
    ['两席轮流接奶与同屏出料', 'check-coop', '--counter-dose'],
    ['四张冰沙签备足十二份冰，提桶读档', 'check-stock-ice', '--slush'],
    ['冰盒错位，后机九份照提', 'check-stock-ice', '--offset'],
    ['四杯冰沙后机提桶、换冰与双手轮换', 'check-slush-line', 'relay'],
    ['两席持杯连捣与迟到敲击', 'check-coop', '--grip-rod', '--portable'],
    ['双人瓜盆递接、重复按键与回传', 'check-coop', '--pass-fruit', '--portable'],
    ['双人递桶补斗、回传手中加冰', 'check-coop', '--pass-ice'],
    ['空手开奶、按签装两格冰、双扫归还无弃冰', 'check-milk-sweep', '--exact'],
    ['混单双手扫奶冰、读档与店员交付', 'check-milk-sweep'],
    ['瓜奶混扫、捣瓜与接班', 'check-milk-sweep', '--melon', '--outside'],
    ['双份珍珠中途换杯', 'check-coop', '--signed-pearls', '--late-swap'],
    [
      '双人延迟连扫、换手与主机核签',
      'check-coop',
      '--milk-pass',
      '--right-ice',
      '--milk-first',
    ],
    ['双手按余签取杯、短排不碰邻杯', 'check-short-row'],
    ['校庆双键连贴与读档补签', 'check-stage'],
    ['团建两排连贴、扫瓜与视角辅助', 'check-stage', '--melon'],
    ['换盒连配、拆签抽杯和核袋收款', 'check-straws'],
    ['按五杯取整升包', 'check-tea-plan'],
    ['调半升档后持包读档再投茶', 'check-tea-plan', '--half'],
    ['整组拆退半升后读档投茶', 'check-tea-plan', '--split'],
    ['双席换档、旧指令拦截与半升归架', 'check-coop', '--half-tea'],
    ['药房三班拼单、热茶回温与骑手核袋', 'check-pharmacy'],
    ['双人分配吸管和封袋转手', 'check-coop', '--sealed'],
    ['同帧扣盖装袋和尾单取盖', 'check-lids'],
    ['双头扣盖与读档收款', 'check-lid-feed'],
    ['四格卷膜架、直接取卷和跨档装仓', 'check-film-stock'],
    ['左膜右盖，封到一半读档再交付', 'check-lid-feed', '--film'],
    ['左排双手移杯，读档接续双头机并留下玩家中排', 'check-staff-relay'],
    ['联机先按袋再扣盖', 'check-coop', '--bag-lids'],
    ['联机先按盖再装袋', 'check-coop', '--bag-lids', '--lid-first'],
    ['散单偏心锤头、跟单读档到收班', 'check-single-press'],
    ['左排单杯感应购买、切换和读签交付', 'check-single-press', '--sensor'],
    ['定时洗锤中途恢复和读签交付', 'check-single-press', '--wash=timer'],
    ['五杯接力', 'check-guided-rush'],
    ['左排五杯自动捣瓜分茶交付', 'check-guided-rush', '--machine'],
    ['联动泵固定量读档', 'check-pump'],
    ['百杯中途重查壶座、接茶读档后联动', 'check-pump-rows'],
    ['散客夹百杯、空桶停阀后读档续壶', 'check-pump-rows', '--split'],
    ['混合五杯按签分茶读档', 'check-pump', '--mixed'],
    ['团建连贴、按签扫瓜和双手交付', 'check-guided-rush', '--stage'],
    ['干结捣棒、五杯交付和洗棒收班', 'check-guided-rush', '--wash'],
    ['双份珍珠搅打、云顶与热饮', 'check-custom'],
    ['夜班拼单与双机接力', 'check-mixed-stand'],
    ['夜班拼单单人补摇', 'check-mixed-stand', '--manual'],
    ['临期杯隔孔单抽与读档补签指引', 'check-warm-pocket', '--expiry'],
    ['核单前按袋牌抽杯、读档复温再交付', 'check-warm-pocket'],
    ['阀右接杯与热垫交接、双手跟单读档交齐十二杯', 'check-heat-handover', '--finish'],
    ['双份暖红茶珍珠鲜奶从上架到交杯', 'check-warm-latte', '--red', '--boba'],
    ['暖红茶鲜奶上架、泡茶、旋杯、交付', 'check-warm-latte', '--red'],
    ['双份暖珠鲜奶茶按签铺珠、旋杯与交付', 'check-warm-latte', '--boba'],
    ['暖鲜奶茶先做奶底、旋杯升温与交付', 'check-warm-latte'],
    ['后场逐牌上下架', 'check-menu-reach'],
    ['鲜奶共限与单款售罄读档', 'check-daily-limit'],
    ['按签查方与全菜单', 'check-recipe-focus'],
    ['取签前改冰与持杯改糖、读档交付', 'check-change-ice'],
    ['取餐牌选薄泡杯、抽杯重摇与原袋核单', 'check-foam-rescue'],
    ['七片暖柠檬敞口热浸、读档和交付', 'check-warm', '--lemon'],
    ['红壶柠檬茶敞口热浸、读档和交付', 'check-warm', '--red'],
    ['冷热混单双手读档、单垫换杯和封盖', 'check-studio'],
    ['红茶上架、提篮读档、出杯洗壶','check-black-tea'],
    ['壶盖和壶嘴分派、双手接红茶中读档', 'check-red-spout'],
    ['满袋等取、阿满预制和两杯同开奶', 'check-red-handoff'],
    ['红茶包在途时收奶、补货、搅珠和读档', 'check-red-interval'],
    ['熟客九杯按款出签与开早预留', 'check-red-route'],
    ['开早装糖嘴、按缺口订奶及入柜', 'check-opening-dairy'],
    ['第六天交齐后派阿满洗糖嘴，读档收尾到次日', 'check-tip-handoff'],
    ['热饮上架、阀下回温与交付', 'check-warm'],
    ['百杯退单重做', 'check-remake-roll'],
    ['退杯日结', 'check-return-slips'],
    ['店员与校庆订单', 'check-staff-rush'],
    ['阀下留杯，抢递临期三杯后排茶', 'check-rush-bag', '--staged'],
    ['双人交接与重连', 'check-coop'],
    ['双人挡住袋架和制冰机', 'check-coop', '--liner-route'],
    ['双人让路后补冰交杯', 'check-coop', '--mixed-ice'],
    ['双人大口阀同时开关', 'check-coop', '--jug-race'],
    ['双人茶阀同时开关', 'check-coop', '--tap-race'],
    ['双人拆箱与延迟交接', 'check-coop', '--unpack'],
    ['拖瓜续切', 'check-coop', '--melon-drag', '--keep-cutting'],
    ['按签分瓜', 'check-portion'],
    ['整排自启', 'check-row'],
    ['空垫排签', 'check-strip-sweep'],
    ['延迟双人排签', 'check-coop', '--shift-strip', '--jitter'],
    ['双键扫杯贴签', 'check-strip'],
    ['离线看板', 'check-board'],
  ]
  // Browser focus and GPU contention can interfere with pointer lock.
  // Let a diagnostic run use the same checks with only one active window.
  let sequence = 0
  async function worker() {
    while (checks.length) {
      const [name, script, ...flags] = checks.shift()
      const capture = await mkdtemp(join(scratch, ++sequence + '-' + script + '-'))
      await run(
        name,
        [join(process.cwd(), script === 'check-offline' ? '.' : 'tests/browser', script + '.mjs'), ...flags],
        capture,
        url,
      )
    }
  }
  if (process.argv.includes('--serial')) await worker()
  else await Promise.all([worker(), worker()])
  // The long replay observes the individual source modules at settlement.
  // Keep this server separate from the unmodified bundle under preview.
  if (process.argv.includes('--joint')) {
    const dev = await createServer({
      server: {
        host: '127.0.0.1',
        port: 0,
        open: false,
        hmr: false,
        watch: null,
      },
    })
    try {
      await dev.listen()
      await run(
        '跨页撕签与长卷折返',
        [join(process.cwd(), 'tests/browser/check-tear.mjs')],
        scratch,
        'http://127.0.0.1:' + dev.httpServer.address().port,
      )
      for (const flags of [
        [],
        ['--dozen'],
        ['--latte'],
        ['--latte', '--dozen', '--wings'],
        ['--boba'],
        ['--boba', '--dozen', '--wings'],
        ['--pearl'],
        ['--pearl', '--dozen', '--meter'],
        ['--lemon', '--dozen'],
        ['--lemon', '--dozen', '--basket'],
      ])
        await run(
          (flags.includes('--lemon')
            ? (flags.includes('--basket') ? '整筐自切暖柠檬' : '拆包暖柠檬')
            : flags.includes('--boba')
            ? '暖珠鲜奶茶'
            : flags.includes('--latte')
              ? '暖奶茶'
              : flags.includes('--pearl')
                ? '双珠'
                : '纯茶') +
            (flags.includes('--dozen') ? '保温与团单续订' : '空调之争冷热拼单'),
          [join(process.cwd(), 'tests/browser/check-warm-party.mjs'), '--sample', ...flags],
          scratch,
          'http://127.0.0.1:' + dev.httpServer.address().port,
        )
      await run(
        '第七天双百杯跟单与收班',
        [
          join(process.cwd(), 'tests/browser/check-large-rush.mjs'),
          '100',
          '--joint',
          '--staff',
          '3',
          '--prep',
          '--lift',
          '--close',
          '--dispatch',
          '--peels',
          '--near',
        ],
        scratch,
        'http://127.0.0.1:' + dev.httpServer.address().port,
      )
    } finally {
      await dev.close()
    }
  }
} finally {
  await server?.close()
  if (failures.length) {
    console.error('未通过', failures, '现场文件', scratch)
    process.exitCode = 1
  } else await rm(scratch, { recursive: true, force: true })
}
