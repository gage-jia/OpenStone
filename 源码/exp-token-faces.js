// The action log, old saves and some triggers store internal ids. Keep them
// stable, including their golden/discounted copies, and join by exact print.
// A name is not an identifier: each drink has three different supplied faces.
{
 const forms={
   2131:'VAC_520t',2130:'VAC_520t2',2133:'VAC_951t',2132:'VAC_951t2',
   2135:'VAC_404t1',2134:'VAC_404t2',2137:'VAC_323t',2136:'VAC_323t2',
   2211:'VAC_916t2',2212:'VAC_916t3',2507:'VAC_338t',2508:'VAC_338t2',
   2416:'WORK_050t',2417:'WORK_017t',2418:'WORK_030t',
   2764:'VAC_702t',2765:'VAC_702t2',2766:'VAC_702t3',2767:'VAC_702t4'
 };
 for(const [id,code] of Object.entries(forms)){
   const old=catalog[id],face=byCode(code);
   if(!old||!face||old.name!==face.name||old.type!==face.type||old.cost!==face.cost)
     throw Error('衍生卡面和规则不匹配 '+id+' / '+code);
   Object.assign(old,{code,sourceId:face.id,text:face.text,jobs:face.jobs,rawRarity:face.rawRarity,
     rarity:face.rarity,spellSchool:face.spellSchool,mechanics:face.mechanics});
   // A directly referenced print (e.g. in the gallery) must be usable too.
   if(!face.playable)reg(code,effects[id]);
 }
 // Artwork for legacy effects. Do not move the internal rule or give a
 // token another card's triggers just because the two share an illustration.
 const faces={
   2006:'WW_001t',2014:'CORE_FP1_007',2015:'FP1_007t',2046:'ETC_113t',2047:'ETC_113t',
   2050:'HERO_11bpt',2051:'CS2_050',2052:'CS2_051',2053:'CS2_052',2054:'NEW1_009',
   2071:'TOY_307t',2077:'TIME_000ta',2078:'TIME_000tb',
   2082:'DREAM_01',2083:'DREAM_02',2084:'DREAM_03',2085:'DREAM_04',
   2101:'VAC_509t',2111:'VAC_940t',2123:'hexfrog',2140:'EX1_014t',
   2141:'TSC_650a',2142:'TSC_650d',2143:'WORK_025a',2144:'WORK_025b',
   2154:'TSC_650t',2155:'TSC_650t4',2200:'CS2_101t',2201:'HERO_11bpt',
   2204:'TIME_700t',2210:'TOY_811t',2213:'VAC_514t',2218:'RLK_061t',
   2231:'VAC_926t',2232:'VAC_933t',2233:'TLC_903t',2234:'TLC_630t',2245:'VAC_917t',
   2302:'TOY_513t',2305:'VAC_511t',2372:'ONY_005ta5t',2374:'GVG_110t',2375:'VAC_464t27t',
   2376:'CORE_GVG_085',2377:'OG_145',2378:'BOT_911',2379:'ETC_321',2380:'ETC_109',
   2405:'OG_047a',2406:'OG_047b',2407:'CORE_OG_047',2414:'WORK_024t',2415:'TIME_042t',
   2423:'TIME_704t',2448:'VAC_945t',2452:'TTN_926a',2453:'TTN_926b',2494:'EX1_tk34',2495:'YOG_514',
   2498:'CORE_EX1_287',2499:'CORE_EX1_289',2509:'TOY_652t',2520:'GVG_110t',
   2527:'TIME_044t1',2528:'TIME_044t2',2529:'VAC_923t',2539:'CORE_CS2_072',2540:'CORE_CS2_074',
   2590:'VAC_525t1',2591:'VAC_525t2',2601:'CORE_EX1_238',2615:'CORE_EX1_414',
   2617:'EX1_279',2631:'CORE_EX1_619',2633:'CORE_CS2_093',2635:'CORE_EX1_246',
   2636:'CORE_CS1_112',2637:'CORE_EX1_259',2640:'CORE_EX1_197',2642:'CORE_EX1_309',
   2643:'EX1_407',2646:'CORE_EX1_312',2662:'CORE_EX1_250',2669:'CORE_EX1_559',
   2673:'CORE_EX1_323',2674:'EX1_298',2690:'WORK_027t1',2691:'WORK_027t2',2692:'WORK_027t3',
   2716:'VAC_955t',2717:'TSC_052t',2727:'CFM_621_m4',
   2730:'CFM_621t2',2731:'CFM_621t3',2732:'CFM_621t4',2733:'CFM_621t5',2734:'CFM_621t6',
   2735:'CFM_621t8',2736:'CFM_621t9',2737:'CFM_621t10',2738:'CFM_621t37',2739:'VAC_523t',
   2977:'VAC_420t',2978:'CS2_082',2979:'NEW1_032',2980:'NEW1_033',2981:'NEW1_034',
   2985:'EX1_277',2987:'CORE_CS2_024',2988:'CORE_CS2_032'
 };
 // The treasure pool omits suffix 13 in the supplied season.
 for(let n=2;n<=31;n++)if(n!==13)faces[2340+n]='VAC_464t'+n;
 for(const [id,code] of Object.entries(faces)){
   const old=catalog[id],face=byCode(code);
   if(!old||!face||old.type!==face.type)throw Error('没有对应的衍生卡面 '+id+' / '+code);
   old.faceCode=code;
 }
 // Cards in travel rewards and other generated-only pools that are not
 // draftable this season. The artwork comes from the user's complete set.
 const extras={
   2002:'BOT_511t',2003:'GDB_430',2122:'TOY_382t',2138:'ETC_201t2',2139:'ETC_201t',
   2230:'BT_175t',2408:'CS2_013t',2409:'CS2_013',2441:'CS2_008',2442:'EX1_173',
   2497:'CS2_tk1',2598:'TOY_913t1',2599:'TOY_913t2',2600:'TOY_913t3',
   2602:'EX1_308',2603:'EX1_124',2604:'DS1_233',2605:'CS2_045',2606:'CS2_039',
   2607:'EX1_241',2608:'CS2_011',2609:'EX1_408',2610:'CS2_046',2611:'EX1_567',
   2612:'EX1_116',2613:'EX1_384',2614:'NEW1_010',2616:'EX1_543',2618:'EX1_116t',
   2630:'EX1_066',2632:'EX1_622',2634:'CS2_026',2638:'EX1_334',2639:'EX1_626',
   2641:'EX1_303',2644:'NEW1_007',2645:'NEW1_004',2647:'NEW1_007b',2648:'NEW1_007a',
   2660:'EX1_144',2661:'EX1_295',2663:'EX1_164',2664:'CS2_077',2665:'EX1_110',
   2666:'EX1_354',2667:'EX1_016',2668:'NEW1_008',2670:'EX1_411',2671:'EX1_198',
   2672:'EX1_573',2675:'EX1_383',2676:'CS1_113',2677:'EX1_110t',2678:'EX1_573t',
   2680:'EX1_164a',2681:'EX1_164b',2682:'NEW1_008a',2683:'NEW1_008b',
   2684:'EX1_573a',2685:'EX1_573b',2984:'CS2_022',2986:'CS2_027'
 };
 for(let n=1;n<=8;n++)extras[2717+n]='ICC_314t'+n;
 for(const [id,code] of Object.entries(extras))catalog[id].extraFace=code;
 // Map rule tokens to the corresponding prints in the expanded collection.
 // Retain each token's original rules and internal number for existing saves.
 const related={
   2004:'EDR_492t',2016:'GAME_005',2029:'UNG_999t2t1',
   2040:'DINO_410t2',2041:'DINO_410t3',2042:'DINO_410t4',2043:'DINO_410t5',2044:'DINO_410t',
   2162:'TOY_375t',2202:'CS2_101t',2300:'TOY_351t',2310:'GDB_237t',2317:'TLC_460t',
   2318:'TLC_817t3',2319:'TLC_817t4',2320:'TLC_817t5',2412:'MIS_307t',2413:'MIS_307t1',
   2424:'TOY_504t',2496:'TOY_373t',2521:'SC_403a',2522:'SC_403b',2523:'SC_403c',2524:'SC_403d',
   2525:'SC_403f',2542:'SC_003t',2552:'EDR_810t',2556:'EDR_840t1',2557:'EDR_840t',2558:'EDR_840t2',
   2592:'EDR_813at',2700:'EDR_847pt2',2701:'EDR_851t',2703:'SC_403t',2706:'EDR_445pt3',
   2723:'LEG_RLK_125',2973:'BT_025',2974:'BT_011',2975:'BT_024',2982:'TOY_501t',2983:'CS2_mirror'
 };
 for(let tier=1;tier<=3;tier++){
   related[2739+tier]='TLC_100t'+tier;
   for(let i=1;i<=7;i++)related[2742+(tier-1)*7+i]='TLC_100t'+tier+i;
 }
 for(const [id,code] of Object.entries(related)){
   const unit=catalog[id],print=byCode(code);
   if(unit&&print&&unit.type===print.type&&unit.name===print.name)unit.faceCode=code;
 }
 for(let i=2425;i<=2438;i++)if(catalog[i])catalog[i].artCode='TOY_504t';
 // Summoned variants whose abilities or stats differ from the illustration.
 // VAC_523t has an empty printed parchment. ActiveText adds both ingredients.
 const illustrations={
   2081:'VAC_935t',2104:'TTN_950t2',2107:'TTN_950t2',2202:'CS2_101t',2221:'VAC_533t',
   2224:'VAC_339t',2541:'TIME_713t'
 };
 for(const [id,code] of Object.entries(illustrations))catalog[id].artCode=code;
}

// Choice ids are actions, not playable cards. Their mana cost, targeting and
// numeric ids must stay unchanged, even when the parent spell's cost appears
// on the print (e.g. all three constellations in Starry Night).
{
 const decisions={
   2020:'UNG_999t6',2021:'UNG_999t13',2022:'UNG_999t14',2023:'UNG_999t3',2024:'UNG_999t8',
   2025:'UNG_999t2',2026:'UNG_999t5',2027:'UNG_999t7',2028:'UNG_999t10',
   2145:'VAC_907t1',2146:'VAC_907t2',2147:'VAC_907t3',
   2148:'EDR_209a',2149:'EDR_209b',2150:'EDR_263a',2151:'EDR_263b',
   2152:'EDR_233a',2153:'EDR_233b',2307:'EDR_872A',2308:'EDR_872B',
   2402:'TOY_801b',2403:'TOY_801a',2439:'EDR_517A',2440:'EDR_517B',
   2450:'EDR_843a',2451:'EDR_843b',2454:'GDB_851a',2455:'GDB_851b',
   2456:'EDR_463a',2457:'EDR_463b',2458:'EDR_490a',2459:'EDR_490b',
   2500:'EDR_257a',2501:'EDR_257b',2502:'FIR_951t2',2503:'FIR_951t3',2504:'FIR_951t4',
   2510:'EDR_525A',2511:'EDR_525B',2513:'TIME_036t',2559:'EDR_820a',2560:'EDR_820b',
   2593:'EDR_813a',2594:'EDR_813b',2595:'EDR_570A',2596:'EDR_570B',
   2707:'GDB_100a',2708:'GDB_100b',2709:'GDB_100c',
   2769:'MIS_916a',2770:'MIS_916b',2771:'MIS_916c'
 };
 for(const [i,n] of [8,5,1,4,3,2,6,7,9,10,11].entries())decisions[2060+i]='HERO_'+String(n).padStart(2,'0')+'bp';
 for(const [id,code] of Object.entries(decisions)){
   const item=catalog[id],print=byCode(code);
   if(!item||!print)continue;
   item.faceCode=code;
   if(item.skillJob)item.type='power';
   item.name=print.name;
 }
 // Other generated objects can become choices, too. Only show a full
 // print if its type, fee and stats match. Variants with changed stats can
 // still use their supplied illustration under the game's dynamic frame.
 const tokens={
   2007:'GDB_331t1',2017:'EDR_260',2045:'TID_711t',2055:'TOY_340t1',
   2072:'TOY_312t',2074:'TOY_601t',2079:'TOY_341t',2080:'TLC_829t',2081:'VAC_935t',
   2105:'TLC_237t',2106:'ULD_134t',2116:'EX1_554t',2118:'UNG_920t2',2119:'EDR_850pe',2121:'EX1_538t',
   2156:'EDR_209t5',2157:'EX1_tk11',2158:'EDR_233t2',2161:'SC_756t',2164:'TOY_380t',
   2221:'VAC_533t',2224:'VAC_339t',2242:'TLC_513t2',2243:'DMF_514t2',2244:'DMF_514t',2247:'TOY_813t',
   2249:'TOY_521t1',2250:'DMF_238t',2252:'TOY_604t',2301:'TOY_915t',2304:'EDR_416t',
   2311:'TLC_433t',2312:'TLC_433t2',2313:'TLC_631t',2314:'TLC_513t',2315:'TLC_239t',
   2316:'TLC_830t',2321:'TLC_229t14',2322:'TLC_602t',2323:'UNG_028t',2324:'UNG_067t1',
   2325:'UNG_116t',2326:'UNG_829t1',2327:'UNG_920t1',2328:'UNG_942t',2329:'UNG_954t1',
   2330:'UNG_940t8',2331:'UNG_829t2',2332:'UNG_829t3',2333:'UNG_934t1',2373:'EX1_554t',
   2400:'TLC_234t',2401:'TSC_945t',2404:'TOY_801t',2410:'GDB_124t2',2411:'MIS_300t',
   2443:'TLC_813',2444:'TLC_446t2',2445:'TLC_446t3',2446:'TLC_446t4',2447:'TOY_879t',
   2449:'GDB_136t',2460:'EDR_490t',2506:'TOY_828t',2514:'TLC_519t',2526:'EDR_454t',
   2553:'EDR_818t',2554:'GDB_118t',2555:'GDB_118t2',2570:'SC_671t1',2585:'TLC_841t',
   2587:'MIS_918t',2597:'SC_019t',2700:'EDR_847pt2',2701:'EDR_851t',2702:'SC_751t',2705:'TOY_829t',2715:'BOT_312t',
   2773:'DAL_613',2774:'DAL_614',2775:'DAL_615',2776:'DAL_739',2777:'DAL_741',
   2778:'DRG_052',2779:'ULD_616',2970:'TLC_241t',2972:'GDB_234t'
 };
 for(let n=1;n<=8;n++)tokens[2529+n]='GDB_471t'+(n===1?'':n);
 for(let n=1;n<=5;n++)tokens[2709+n]='EDR_846t'+n;
 for(const [id,code] of Object.entries(tokens)){
   const c=catalog[id],print=byCode(code);
   if(!c||!print||c.code||c.extraFace||c.faceCode||c.type!==print.type)continue;
   if(c.atk===print.atk&&c.hp===print.hp&&c.cost===print.cost)c.faceCode=code;
   else c.artCode=code;
 }
}
