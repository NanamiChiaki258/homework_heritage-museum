/**
 * 离线快照（只读缓存）
 * ------------------------------------------------------------
 * 小程序工程根必须自包含，无法在运行时访问 server/ 与 shared/，
 * 因此这里保存一份「由真实接口导出」的快照，字段与 GET /api/items/:id 一致，
 * 另外补三个本地字段：cover（本地封面）、gallery[].local（本地图集）、无 video 的降级。
 *
 * 用途有两条：
 *   1. 接口不可达时（答辩现场未启后端、真机域名未备案）仍能浏览，界面会标注「离线示例」；
 *   2. 首屏先用快照渲染骨架，避免白屏。
 *
 * 重新导出：node tools/export-snapshot.mjs（见该文件说明）。
 * 生成时间：2026-12-14 14:07:31
 * 数据来源：GET /api/items?status=1&pageSize=50 + GET /api/items/:id + GET /api/categories?enabled=1
 */

const SNAPSHOT = {
  "generatedAt": "2026-12-14 14:07:31",
  "origin": "GET /api/items?status=1&pageSize=50 + GET /api/items/:id + GET /api/categories?enabled=1",
  "categories": [
    {
      "id": 1,
      "name": "传统美术",
      "slug": "fine-arts",
      "count": 0
    },
    {
      "id": 2,
      "name": "传统技艺",
      "slug": "craft",
      "count": 0
    },
    {
      "id": 3,
      "name": "传统戏剧",
      "slug": "opera",
      "count": 0
    },
    {
      "id": 4,
      "name": "民俗",
      "slug": "folk",
      "count": 0
    }
  ],
  "items": [
    {
      "id": 8,
      "title": "苗族银饰锻制技艺",
      "summary": "錾刻拉丝、锻打焊接，一身银饰即一部族群记忆。",
      "content": "苗族银饰以錾刻、拉丝、编结、焊接为主要工序，一件银冠常需上万次锤击。纹样多取蝴蝶妈妈、龙凤、鱼鸟等族群图腾，不同支系的形制差异即身份标识。\n\n银饰在节庆与婚俗中使用，重量与繁复程度反映家族礼俗，也是可传承的家庭资产。",
      "category_id": 2,
      "category_name": "传统技艺",
      "region": "贵州黔东南",
      "heritage_level": "国家级",
      "inheritor": "黔东南银饰锻造传承群体",
      "year": "2006",
      "view_count": 65,
      "favorite_count": 9,
      "cover_url": "/uploads/covers/08-yinshi.webp",
      "cover": "/assets/covers/08-yinshi.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/08-yinshi.webp",
          "local": "/assets/covers/08-yinshi.jpg",
          "caption": "银冠錾刻"
        },
        {
          "url": "/uploads/gallery/08-yinshi-2.webp",
          "local": "/assets/gallery/08-yinshi-2.jpg",
          "caption": "拉丝编结"
        },
        {
          "url": "/uploads/gallery/08-yinshi-3.webp",
          "local": "/assets/gallery/08-yinshi-3.jpg",
          "caption": "节庆盛装"
        }
      ],
      "timeline": [
        {
          "yearLabel": "明清",
          "title": "银饰工艺成熟",
          "description": "黔东南地区银饰形制与纹样体系基本定型。"
        },
        {
          "yearLabel": "2006",
          "title": "列入国家级名录",
          "description": "苗族银饰锻制技艺列入第一批国家级非物质文化遗产名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 7,
      "title": "榫卯木作技艺",
      "summary": "不用一钉一铆，靠木与木的咬合立起千年屋架。",
      "content": "榫卯是中国传统木构建筑与家具的核心连接方式，凸者为榫，凹者为卯。燕尾榫、格肩榫、粽角榫等形态各殊，受力方向各异，可拆可装而结构不散。\n\n斗拱层叠挑出，将屋面荷载层层传递至柱，兼具结构与装饰。木作讲究「材分八等」，选材、干燥、画线、凿眼皆有严格次序。",
      "category_id": 2,
      "category_name": "传统技艺",
      "region": "山西、浙江、福建等地",
      "heritage_level": "国家级",
      "inheritor": "传统木作传承群体",
      "year": "2009",
      "view_count": 70,
      "favorite_count": 12,
      "cover_url": "/uploads/covers/07-maosun.webp",
      "cover": "/assets/covers/07-maosun.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/07-maosun.webp",
          "local": "/assets/covers/07-maosun.jpg",
          "caption": "斗拱层叠"
        },
        {
          "url": "/uploads/gallery/07-maosun-2.webp",
          "local": "/assets/gallery/07-maosun-2.jpg",
          "caption": "燕尾榫咬合"
        },
        {
          "url": "/uploads/gallery/07-maosun-3.webp",
          "local": "/assets/gallery/07-maosun-3.jpg",
          "caption": "墨斗画线"
        }
      ],
      "timeline": [
        {
          "yearLabel": "河姆渡",
          "title": "榫卯萌芽",
          "description": "新石器时代遗址已出现带榫卯的木构件。"
        },
        {
          "yearLabel": "唐宋",
          "title": "体系成熟",
          "description": "《营造法式》系统总结木作制度与材分等级。"
        },
        {
          "yearLabel": "2009",
          "title": "列入人类非遗",
          "description": "中国传统木结构营造技艺列入人类非物质文化遗产代表作名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 6,
      "title": "皮影戏",
      "summary": "灯下影动，一张驴皮刻出千军万马。",
      "content": "皮影戏以兽皮或纸板雕刻影人，借灯幕投影演出。影人分头、身、四肢多节，以竹签操纵，动作与唱腔、锣鼓紧密咬合。\n\n剧目多改编自历史演义与民间传说，一个戏班往往兼编、演、奏于一身。雕刻工序包括选皮、制皮、画稿、镂刻、敷彩、缀结等。",
      "category_id": 3,
      "category_name": "传统戏剧",
      "region": "陕西、河北、甘肃等地",
      "heritage_level": "国家级",
      "inheritor": "各地皮影戏班社",
      "year": "2011",
      "view_count": 79,
      "favorite_count": 15,
      "cover_url": "/uploads/covers/06-piying.webp",
      "cover": "/assets/covers/06-piying.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/06-piying.webp",
          "local": "/assets/covers/06-piying.jpg",
          "caption": "影人雕刻"
        },
        {
          "url": "/uploads/gallery/06-piying-2.webp",
          "local": "/assets/gallery/06-piying-2.jpg",
          "caption": "灯幕演出"
        },
        {
          "url": "/uploads/gallery/06-piying-3.webp",
          "local": "/assets/gallery/06-piying-3.jpg",
          "caption": "敷彩工序"
        }
      ],
      "timeline": [
        {
          "yearLabel": "汉代",
          "title": "影戏传说",
          "description": "史载方士以影娱人，被视为皮影戏源头之一。"
        },
        {
          "yearLabel": "宋代",
          "title": "影戏盛行",
          "description": "北宋汴京瓦舍勾栏中影戏已成常规演出。"
        },
        {
          "yearLabel": "2011",
          "title": "入选人类非遗",
          "description": "中国皮影戏列入人类非物质文化遗产代表作名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 5,
      "title": "中国剪纸",
      "summary": "一把剪刀一张红纸，剪出民间最直白的时间与心愿。",
      "content": "剪纸以纸为材，以剪、刻为法，常见形式有窗花、喜花、门笺、鞋花等。北方剪纸浑厚粗犷，南方剪纸秀丽纤细，题材多为吉庆纹样与生活场景。\n\n剪纸的纹样体系讲究「图必有意，意必吉祥」，如莲生贵子、连年有余，皆以谐音与象征构成。",
      "category_id": 1,
      "category_name": "传统美术",
      "region": "全国多地",
      "heritage_level": "国家级",
      "inheritor": "各地剪纸传承群体",
      "year": "2006",
      "view_count": 88,
      "favorite_count": 18,
      "cover_url": "/uploads/covers/05-jianzhi.webp",
      "cover": "/assets/covers/05-jianzhi.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/05-jianzhi.webp",
          "local": "/assets/covers/05-jianzhi.jpg",
          "caption": "窗花"
        },
        {
          "url": "/uploads/gallery/05-jianzhi-2.webp",
          "local": "/assets/gallery/05-jianzhi-2.jpg",
          "caption": "刻纸刀法"
        },
        {
          "url": "/uploads/gallery/05-jianzhi-3.webp",
          "local": "/assets/gallery/05-jianzhi-3.jpg",
          "caption": "纹样谱系"
        }
      ],
      "timeline": [
        {
          "yearLabel": "南北朝",
          "title": "剪纸雏形",
          "description": "吐鲁番出土团花纹剪纸，为现存较早实物。"
        },
        {
          "yearLabel": "明清",
          "title": "民俗化普及",
          "description": "剪纸广泛用于岁时节令与婚丧礼俗。"
        },
        {
          "yearLabel": "2006",
          "title": "列入国家级名录",
          "description": "剪纸列入第一批国家级非物质文化遗产名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 4,
      "title": "龙泉青瓷烧制技艺",
      "summary": "梅子青与粉青两色难求，一窑之内成败只在火候半刻。",
      "content": "龙泉青瓷始于三国两晋，南宋时以「粉青」「梅子青」达到巅峰，釉层肥厚如玉，开片自然。烧制需在还原焰中精确控制温度与气氛，釉色偏差往往只在一线之间。\n\n当代龙泉青瓷在继承传统器型的同时，尝试与清洗、茶器等日用场景结合，使古法重回生活。",
      "category_id": 2,
      "category_name": "传统技艺",
      "region": "浙江龙泉",
      "heritage_level": "国家级",
      "inheritor": "龙泉青瓷传承群体",
      "year": "2006",
      "view_count": 97,
      "favorite_count": 21,
      "cover_url": "/uploads/covers/04-qingci.webp",
      "cover": "/assets/covers/04-qingci.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/04-qingci.webp",
          "local": "/assets/covers/04-qingci.jpg",
          "caption": "梅子青釉"
        },
        {
          "url": "/uploads/gallery/04-qingci-2.webp",
          "local": "/assets/gallery/04-qingci-2.jpg",
          "caption": "开片细节"
        },
        {
          "url": "/uploads/gallery/04-qingci-3.webp",
          "local": "/assets/gallery/04-qingci-3.jpg",
          "caption": "窑位排布"
        }
      ],
      "timeline": [
        {
          "yearLabel": "三国两晋",
          "title": "龙泉窑始烧",
          "description": "龙泉一带出现早期青瓷窑场。"
        },
        {
          "yearLabel": "南宋",
          "title": "釉色巅峰",
          "description": "粉青、梅子青烧成，龙泉窑进入鼎盛期。"
        },
        {
          "yearLabel": "2006",
          "title": "列入国家级名录",
          "description": "龙泉青瓷烧制技艺列入第一批国家级非物质文化遗产名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 3,
      "title": "昆曲",
      "summary": "水磨调一唱三叹，被称为「百戏之祖」的雅部声腔。",
      "content": "昆曲起源于元末明初的昆山腔，经魏良辅等改良形成「水磨调」，唱腔细腻婉转，一字可作数息。伴奏以笛为主，锣鼓为辅，念白分官白与苏白。\n\n表演程式讲究「手、眼、身、法、步」，一颦一笑皆有规范。《牡丹亭》《长生殿》《桃花扇》为经典保留剧目。",
      "category_id": 3,
      "category_name": "传统戏剧",
      "region": "江苏昆山、苏州",
      "heritage_level": "国家级",
      "inheritor": "江苏省昆剧院传承群体",
      "year": "2001",
      "view_count": 106,
      "favorite_count": 25,
      "cover_url": "/uploads/covers/03-kunqu.webp",
      "cover": "/assets/covers/03-kunqu.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/03-kunqu.webp",
          "local": "/assets/covers/03-kunqu.jpg",
          "caption": "水袖身段"
        },
        {
          "url": "/uploads/gallery/03-kunqu-2.webp",
          "local": "/assets/gallery/03-kunqu-2.jpg",
          "caption": "戏台一角"
        },
        {
          "url": "/uploads/gallery/03-kunqu-3.webp",
          "local": "/assets/gallery/03-kunqu-3.jpg",
          "caption": "曲笛伴奏"
        }
      ],
      "timeline": [
        {
          "yearLabel": "元末明初",
          "title": "昆山腔成型",
          "description": "顾坚等人在昆山一带创腔，为昆曲前身。"
        },
        {
          "yearLabel": "明代中叶",
          "title": "水磨调改良",
          "description": "魏良辅融合南北曲，创「水磨调」，昆曲唱法基本定型。"
        },
        {
          "yearLabel": "2001",
          "title": "入选人类非遗",
          "description": "昆曲被联合国教科文组织列入首批「人类口头和非物质遗产代表作」。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 2,
      "title": "景德镇手工制瓷技艺",
      "summary": "七十二道工序成器，从拉坯到柴窑烧成，全靠一双手的尺度。",
      "content": "景德镇制瓷以「白如玉、明如镜、薄如纸、声如磬」著称。完整工序包括采石、淘洗、练泥、拉坯、修坯、晒坯、刻花、施釉、烧窑等七十二道，其中拉坯要求一日成坯千件而形制不差，柴窑把桩师傅凭火色判断窑温。\n\n青花、粉彩、玲珑、颜色釉为四大传统名瓷，其釉料配方多以师徒口传方式延续。",
      "category_id": 2,
      "category_name": "传统技艺",
      "region": "江西景德镇",
      "heritage_level": "国家级",
      "inheritor": "景德镇传统制瓷传承群体",
      "year": "2006",
      "view_count": 118,
      "favorite_count": 27,
      "cover_url": "/uploads/covers/02-cizhi.webp",
      "cover": "/assets/covers/02-cizhi.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/02-cizhi.webp",
          "local": "/assets/covers/02-cizhi.jpg",
          "caption": "拉坯成器"
        },
        {
          "url": "/uploads/gallery/02-cizhi-2.webp",
          "local": "/assets/gallery/02-cizhi-2.jpg",
          "caption": "青花分水"
        },
        {
          "url": "/uploads/gallery/02-cizhi-3.webp",
          "local": "/assets/gallery/02-cizhi-3.jpg",
          "caption": "柴窑窑火"
        }
      ],
      "timeline": [
        {
          "yearLabel": "汉代",
          "title": "窑业初兴",
          "description": "昌南一带出现早期陶窑，为后世瓷业奠定基础。"
        },
        {
          "yearLabel": "北宋",
          "title": "景德年间赐名",
          "description": "因所产青白瓷质优，以年号「景德」名镇。"
        },
        {
          "yearLabel": "明清",
          "title": "御窑厂设立",
          "description": "明清两代设御窑厂，形成「官搭民烧」的生产组织。"
        },
        {
          "yearLabel": "2006",
          "title": "列入国家级名录",
          "description": "手工制瓷技艺列入第一批国家级非物质文化遗产名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    },
    {
      "id": 1,
      "title": "苏绣",
      "summary": "以针代笔、以线代色，一根丝线可劈成数十缕的江南绣艺。",
      "content": "苏绣发源于苏州吴县一带，至今已有两千余年历史。其特点为「平、齐、细、密、和、光、顺、匀」，绣工以劈丝见长，最细处一丝可劈至数十分之一。代表作双面绣正反两面异色异样，针脚藏于图案之中，不见起落。\n\n当代苏绣在题材上不断拓展，从传统花鸟走兽延伸到摄影写实与抽象构成，形成了观赏绣、实用绣并行的格局。",
      "category_id": 1,
      "category_name": "传统美术",
      "region": "江苏苏州",
      "heritage_level": "国家级",
      "inheritor": "苏州刺绣传承群体",
      "year": "2006",
      "view_count": 153,
      "favorite_count": 31,
      "cover_url": "/uploads/covers/01-suxiu.webp",
      "cover": "/assets/covers/01-suxiu.jpg",
      "gallery": [
        {
          "url": "/uploads/covers/01-suxiu.webp",
          "local": "/assets/covers/01-suxiu.jpg",
          "caption": "双面绣团扇"
        },
        {
          "url": "/uploads/gallery/01-suxiu-2.webp",
          "local": "/assets/gallery/01-suxiu-2.jpg",
          "caption": "劈丝与绣绷"
        },
        {
          "url": "/uploads/gallery/01-suxiu-3.webp",
          "local": "/assets/gallery/01-suxiu-3.jpg",
          "caption": "丝线色卡"
        }
      ],
      "timeline": [
        {
          "yearLabel": "宋代",
          "title": "绣画兴起",
          "description": "苏州设绣局，绣品由实用走向观赏，出现以名家书画为粉本的绣画。"
        },
        {
          "yearLabel": "明清",
          "title": "「苏绣」之名确立",
          "description": "苏州成为江南织造中心，民间绣坊遍布阊门一带，形成行业分工。"
        },
        {
          "yearLabel": "1950s",
          "title": "双面绣技艺突破",
          "description": "苏州刺绣研究所成立，散针、乱针等技法被系统整理。"
        },
        {
          "yearLabel": "2006",
          "title": "列入国家级名录",
          "description": "苏绣被列入第一批国家级非物质文化遗产代表性项目名录。"
        }
      ],
      "video_url": "",
      "updated_at": "2026-12-12 22:38:20"
    }
  ]
};

module.exports = SNAPSHOT;
