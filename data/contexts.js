// Original study examples, collocations and usage notes. Load after syllables.js.
// The empty third field marks an original example. Credited pairs keep their source.
(() => {
  const add = (word, {phr, ex, groups, family, ...fields}) => {
    const entry = lexicon[word];
    const unique = items => [...new Set(items)];
    const examples = ex.map(([en, cn]) => [en, cn, '']);
    const existing = entry.ex || [];
    const first = existing.findIndex(row => !row[2]);
    // Keep hand-edited material at the front, including the original genuine card.
    const start = first === 0 ? existing.findIndex(row => row[2]) : 0;
    const cut = start < 0 ? existing.length : start;
    entry.ex = [...existing.slice(0, cut), ...examples, ...existing.slice(cut)]
      .filter(([en], i, all) => all.findIndex(row => row[0] === en) === i);
    entry.phr = unique(first === 0 ? [...entry.phr, ...phr] : phr);
    if (family) entry.fam = unique([...family, ...(entry.fam || [])]);
    if (groups) {
      entry.senses = groups.map(([gloss, syn, ant = []]) => ({gloss, syn, ant}));
      for (const key of ['syn', 'ant']) entry[key] = unique(entry.senses.flatMap(s => s[key]));
    }
    Object.assign(entry, fields);
  };

  add('retain', {
    c:'vt. 保留，保持；记住；聘请（律师等）',
    phr:['retain control 保持控制权','retain moisture 保持水分','retain information 记住信息','retain a lawyer 聘请律师'],
    ex:[['These plants retain water in their thick leaves.','这些植物把水分储存在厚实的叶片里。'],['I retain more information when I write by hand.','手写时我能记住更多信息。']]
  });
  add('float', {
    c:'vi. 漂浮，飘动\nvt. 使浮起；提出（想法）\nn. 浮子；游行花车',
    phr:['float on water 浮在水面上','float away 漂走','float an idea 提出一个想法'],
    ex:[['We watched the lanterns float down the river.','我们看着河灯顺流漂去。']]
  });
  add('counsel', {
    c:'n. 忠告，建议；法律顾问\nvt. 劝告，提供咨询',
    phr:['seek legal counsel 寻求法律咨询','wise counsel 明智的忠告','counsel patience 劝人耐心等待'],
    ex:[['She asked her coach for counsel before the final.','决赛前，她向教练征求意见。'],['They counsel students on career choices.','他们为学生提供择业咨询。']]
  });
  add('devil', {
    c:'n. 魔鬼，恶魔；淘气鬼\nvt. 折磨，戏弄',
    phr:['speak of the devil 说曹操，曹操到',"play devil’s advocate 故意提出反对意见以引发讨论"],
    ex:[['The devil in the story was afraid of a tiny mouse.','故事里的魔鬼竟然怕一只小老鼠。']]
  });
  add('accord', {
    c:'n. 协议，协定；一致\nvt. 给予（待遇等）\nvi. 符合，一致',
    phr:['reach an accord 达成协议','in accord with 与…一致','of one’s own accord 自愿地'],
    ex:[['The city decided to rejoin the regional climate accord.','该市决定重新加入地区气候协定。']]
  });
  add('mobile', {
    p: 'ˈməʊbaɪl',
    c: 'adj. 移动的，流动的；行动自如的\nn. 手机（英式）；悬挂式活动装饰物',
    e: 'adj. able to move or be moved from place to place\nadj. designed for use while travelling\nn. a mobile phone, or a hanging decoration with moving parts',
    ex: [
      ['A mobile library visits our village every Friday.', '流动图书馆每周五都会来我们村。'],
      ['My grandfather is still very mobile at ninety.', '爷爷九十岁了，行动依然很自如。'],
      ['I left my mobile on the train.', '我把手机落在火车上了。']
    ],
    phr: ['a mobile library 流动图书馆','a mobile phone 手机','a mobile device 移动设备','mobile data 移动数据流量','a mobile clinic 流动诊所','stay mobile 保持行动能力'],
    note: 'mobile 描述能移动的人或物。英国人常说 my mobile，指自己的手机。美式英语中也常读作 /ˈmoʊbəl/。',
    groups: [['adj. 可以移动的',['portable','movable'],['fixed','stationary']],['adj. 能自如活动的',[],['immobile']]]
  });
  add('chemical', {
    p: 'ˈkemɪkəl',
    c: 'adj. 化学的；与化学有关的\nn. 化学品，化学物质',
    e: 'adj. relating to chemistry or to changes in substances\nn. a substance used or produced in a chemical process',
    ex: [
      ['A chemical reaction gives the leaves their bright red colour.', '一种化学反应让这些叶子呈现出鲜艳的红色。'],
      ['Each chemical must be stored in a clearly labelled container.', '每种化学品都必须存放在标签清晰的容器里。']
    ],
    phr: ['a chemical reaction 化学反应','a chemical bond 化学键','chemical composition 化学成分','a chemical plant 化工厂','a chemical engineer 化学工程师','a chemical substance 化学物质','household chemicals 家用化学品'],
    note: 'chemical 作形容词时修饰 reaction 等名词。作可数名词时表示一种化学品，复数形式为 chemicals。',
    root: 'chemistry 是“化学”，chemist 指“化学家”。chemical 以 -al 结尾，既可作形容词，也可作名词。',
    family: ['chemistry','chemist','chemically'],
    groups: [['n. 化学物质',['chemical substance']]]
  });
  add('mechanical', {
    p: 'məˈkænɪkəl',
    c: 'adj. 机械的；机械式的，呆板的；力学的',
    e: 'adj. relating to machines or the way they work\nadj. done automatically, with little thought or feeling',
    ex: [
      ['The train was delayed by a mechanical fault.', '列车因机械故障晚点了。'],
      ['After hours of greeting guests, my smile felt mechanical.', '迎接了好几个小时的客人后，我觉得自己笑得很僵。']
    ],
    phr: ['a mechanical fault 机械故障','mechanical engineering 机械工程','a mechanical watch 机械表','mechanical energy 机械能','a mechanical smile 僵硬的笑容','a mechanical press 机械压力机'],
    note: '形容机器时，mechanical 指机械装置或工作原理。形容动作或表情时，常带有“缺乏感情”的意味。',
    groups: [['adj. 像机器一样呆板的',['robotic'],['spontaneous']],['adj. 机械的',[],['nonmechanical']]]
  });
  add('communicative', {
    p: 'kəˈmjuːnɪkətɪv',
    c: 'adj. 乐于交流的，健谈的；交际的',
    e: 'adj. willing to talk and share thoughts or feelings\nadj. relating to the exchange of ideas or information',
    ex: [
      ['Leo is more communicative when we go for a walk together.', '我们一起散步时，利奥更愿意敞开心扉。'],
      ['The course takes a communicative approach to language teaching.', '这门课采用交际法进行语言教学。']
    ],
    phr: ['become more communicative 变得更愿意交流','a communicative approach 交际法','communicative competence 交际能力','a communicative task 交际任务'],
    note: '形容人时强调愿意说出想法或感受。talkative 更强调话多。',
    root: 'communicate 表示“交流”。去掉词尾 e，加 -ive，构成形容词 communicative。',
    family: ['communicate','communication','communicator','uncommunicative'],
    groups: [['adj. 乐于交流的',['talkative','expressive'],['uncommunicative','reserved']]]
  });
  add('continuous', {
    p: 'kənˈtɪnjuəs',
    c: 'adj. 连续不断的；连成一片的；进行时的',
    e: 'adj. happening or extending without a break\nadj. describing a verb form for an action in progress',
    ex: [
      ['Three days of continuous rain flooded the fields.', '接连三天的大雨淹没了农田。'],
      ['Draw a continuous line without lifting your pen.', '笔不要离开纸面，画一条连续的线。']
    ],
    phr: ['continuous rain 连绵不断的雨','a continuous flow of water 不间断的水流','a continuous line 一条连续的线','continuous improvement 持续改进','the present continuous 现在进行时','continuous monitoring 持续监测'],
    note: 'continuous 强调中间没有停顿，continual 常指反复发生。拼写按 con·tinu·ous 分组，朗读时有四个音节 /kənˈtɪn.ju.əs/，重读 /tɪn/。',
    family: ['continue','continuity','continuously','discontinuous'],
    groups: [['adj. 连续不断的',['uninterrupted','unbroken'],['intermittent','discontinuous']]]
  });
  add('adequate', {
    p: 'ˈædɪkwət',
    c: 'adj. 足够的；合乎需要的，尚可的',
    e: 'adj. enough in amount or quality for a particular purpose',
    ex: [
      ['The room is small but adequate for our needs.', '房间虽小，但够我们用了。'],
      ['Make sure each plant gets adequate sunlight.', '要确保每株植物都能得到充足的阳光。']
    ],
    phr: ['adequate for our needs 足够满足我们的需要','adequate to the task 能胜任这项任务','adequate protection 充分的保护','an adequate supply of water 充足的供水','barely adequate 勉强够用'],
    note: 'adequate 表示达到了所需的标准，有时含“仅仅够用”之意。读作 /ˈæd.ɪ.kwət/，中间的弱读音节不要漏掉。',
    family: ['adequacy','adequately','inadequate','inadequacy'],
    groups: [['adj. 数量足够的',['sufficient','enough'],['insufficient']],['adj. 达到要求的',['acceptable','satisfactory'],['inadequate']]]
  });
  add('provided', {
    p: 'prəˈvaɪdɪd',
    c: 'conj. 只要，条件是\nv. 提供，供应（provide 的过去式和过去分词）',
    e: 'conj. only if a particular condition is met\nv. past tense and past participle of provide',
    ex: [
      ['You can borrow my bike provided you bring it back by six.', '只要你六点前还回来，就可以借我的自行车。'],
      ['The workshop is free, provided that you register in advance.', '只要提前报名，就可以免费参加工作坊。'],
      ['Each student was provided with a map of the campus.', '每名学生都领到了一张校园地图。']
    ],
    phr: ['provided that 只要，前提是','be provided with 获得，配备有','as provided by law 按照法律规定','in the space provided 在所留的空白处'],
    note: 'provided 后面直接跟条件从句时，that 可以省略。看到 was provided with 时，provided 是 provide 的过去分词。',
    root: 'provide 以 e 结尾，加 d 构成 provided。词尾 -ed 在 /d/ 后读 /ɪd/，独立成一个音节。',
    family: ['provide','provider','provision'],
    groups: [['conj. 在某个条件下',['if']]]
  });
  add('treat', {
    p: 'triːt',
    c: 'v. 对待；把……看作；治疗；请客\nn. 乐事，特别的享受；款待',
    e: 'v. to behave towards someone in a particular way, give medical care or pay for someone to enjoy something\nn. something that gives special pleasure',
    ex: [
      ['Our coach makes sure we treat each other with respect.', '教练要求我们彼此尊重。'],
      ['The clinic can treat minor injuries on site.', '诊所可以当场处理轻伤。'],
      ['Let me treat you to lunch to say thank you.', '我请你吃午饭，表示一下感谢。'],
      ['A day at the beach was a real treat for the children.', '能去海边玩一天，孩子们可开心了。']
    ],
    phr: ['treat someone with respect 尊重某人','treat someone as an equal 平等对待某人','treat an illness 治病','treat someone to dinner 请某人吃晚饭','my treat 我请客','a special treat 一次特别的享受'],
    note: 'treat 表示采取治疗措施，cure 表示治愈。请客时可以说“It’s my treat.”',
    family: ['treatment'],
    groups: [['v. 把……看作',['regard','consider']],['v. 治疗，照护',['care for']],['n. 乐事，享受',['pleasure','delight']]]
  });
  add('scar', {
    p: 'skɑː(r)',
    c: 'n. 疤痕；心灵创伤\nv. 留下伤疤；给……留下创伤',
    e: 'n. a mark left after a wound heals, or a lasting emotional effect of a painful experience\nv. to leave a lasting mark or injury',
    ex: [
      ['A small scar above her eyebrow was the only sign of the fall.', '那次摔倒只在她的眉毛上方留下了一道小疤。'],
      ['A careless remark can leave a lasting emotional scar.', '一句无心的话可能给人留下长久的心理创伤。']
    ],
    phr: ['leave a scar 留下疤痕','a faint scar 一道浅浅的疤','scar tissue 瘢痕组织','an emotional scar 心灵创伤','scar over 愈合结疤'],
    note: 'wound 指伤口，scar 指伤口愈合后留下的痕迹。scar 也可以指经历造成的心理创伤。',
    root: 'scar 作动词时，变为过去式 scarred 和现在分词 scarring 都要双写 r。',
    family: ['scarred'],
    groups: [['n. 伤痕，印记',['mark']],['v. 留下损伤',['damage','disfigure']]]
  });
  add('sweat', {
    p: 'swet',
    c: 'n. 汗，汗水；辛劳\nv. 出汗；为……担心',
    e: 'n. liquid that forms on the skin when you are hot or active\nv. to produce sweat, or to worry about something',
    ex: [
      ['By the time we reached the top, my shirt was soaked in sweat.', '到达山顶时，我的衬衫已经被汗水浸透了。'],
      ['I always sweat a little before I go on stage.', '我每次上台前都会出一点汗。'],
      ['The report looks good. Don’t sweat the small stuff.', '报告写得不错，小事就别太操心了。']
    ],
    phr: ['break out in a cold sweat 突然冒出冷汗','wipe away the sweat 擦去汗水','a bead of sweat 一滴汗珠','work up a sweat 活动到出汗','sweat the small stuff 为琐事操心','no sweat 没问题，小事一桩'],
    note: 'sweat 里的 ea 读 /e/，与 wet 押韵。口语中说“No sweat!”可以表示“没问题”。',
    root: 'sweat 加 -y 变成形容词 sweaty，表示“汗津津的”。sweater 是“毛衣”。',
    family: ['sweaty','sweating','sweater'],
    groups: [['n. 汗水',['perspiration']],['v. 出汗',['perspire']],['v. 担心，焦虑',['worry','fret']]]
  });
  add('genuine', {
    ex: [
      ['The expert confirmed that the painting was genuine.', '专家证实这幅画是真迹。'],
      ['I could hear genuine relief in her voice.', '我听得出她确实松了一口气。']
    ],
    phr: ['a genuine apology 真诚的道歉','a genuine interest in 对……真正的兴趣','a genuine work of art 一件艺术真品']
  });

  // These definitions also appear beside the links in the family pane.
  const glosses = {
    chemically: 'adv. 以化学方式；在化学性质上',
    mechanism: 'n. 机械装置；机制，运作原理',
    mechanically: 'adv. 用机械；机械地，呆板地',
    communicate: 'v. 沟通，交流；传达，传递',
    communication: 'n. 交流，沟通；信息传递，通信',
    communicator: 'n. 善于沟通的人；信息传达者；通信设备',
    continuousness: 'n. 连续性，不间断性',
    adequacy: 'n. 充足，充分；合乎需要',
    adequateness: 'n. 充足，适当（更常用 adequacy）',
    provider: 'n. 提供者，供应商；养家的人',
    provision: 'n. 提供，供应；准备；条款，规定',
    treatment: 'n. 对待，待遇；治疗；处理',
    scarred: 'adj. 有疤痕的；留下心理创伤的',
    sweating: 'n. 出汗，发汗',
    sweaty: 'adj. 汗津津的；让人出汗的',
    sweater: 'n. 毛衣，针织衫'
  };
  for (const [word, c] of Object.entries(glosses)) {
    if (lexicon[word] && !lexicon[word].ex?.some(row => !row[2])) lexicon[word].c = c;
  }
})();
