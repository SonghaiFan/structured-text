import type { CollectionItem, ContentBlock, TextCollection } from "../../src";
const at = (date: string) => ({ kind: "point" as const, at: Date.parse(date) });
const base = (id: string, title: string): CollectionItem => ({
  id,
  title,
  kind: "article",
  topics: [],
  entityIds: [],
  times: {},
  content: { structure: "sequence", blocks: [] },
});
const paragraph = (id: string, text: string): ContentBlock => ({
  id,
  kind: "paragraph",
  parts: [{ type: "text", text }],
});
const collection = (items: CollectionItem[]): TextCollection => ({
  version: 1,
  items,
  entities: [],
  relations: [],
});

export function articleScenario(): TextCollection {
  const article = base("article", "一座社区花园的诞生");
  article.times.published_time = at("2026-07-01T09:00:00+10:00");
  article.content.blocks = [
    paragraph(
      "p1",
      "三月，邻里小组决定把街角空地改造成社区花园[1]。大家希望这里既能种植，也能让居民停下来交谈。",
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      paragraph(
        `p${i + 2}`,
        [
          "最初的讨论围绕步道、座椅和菜畦展开。居民在纸上标记常走的路线，给需要无障碍通行的人留出足够空间。",
          "每周末，小组记录一次现场观察。午后的日照、雨后的积水和行人停留的位置，让设计逐渐具体。",
          "试种没有一次成功。有的种子未能发芽，有的幼苗需要更多遮阴。志愿者把这些结果记在同一本笔记里。",
          "工具和浇水任务由居民轮流承担。为了方便新加入的人，工具箱旁留下了简短的操作说明和联系方式。",
          "五月的开放讨论带来了新的建议：减少装饰，增加可以坐下休息的地方，并让孩子也能参与播种。",
          "最后一次试运行中，小组沿步道逐段检查。所有问题都留下记录，尚未解决的部分也没有从清单里消失。",
        ][i],
      ),
    ),
    paragraph(
      "p8",
      "六月，花园正式开放[2]。这不是工作的终点：居民仍会记录植物状态，并在下一次聚会中讨论调整。",
    ),
  ];
  article.content.blocks[0].times = {
    real_time: at("2026-03-01T09:00:00+11:00"),
  };
  article.content.blocks[7].times = {
    real_time: at("2026-06-01T09:00:00+10:00"),
  };
  // Source narrative order deliberately differs from occurrence time: a flashback.
  article.content.blocks[1].times = {
    real_time: at("2026-04-10T09:00:00+10:00"),
  };
  article.content.blocks[2].times = {
    real_time: at("2026-03-15T09:00:00+11:00"),
  };
  article.content.blocks[3].times = {
    real_time: {
      kind: "interval",
      start: Date.parse("2026-04-12T09:00:00+10:00"),
      end: Date.parse("2026-04-18T09:00:00+10:00"),
    },
  };
  article.content.blocks.forEach((block, i) => {
    block.topics = i === 7 ? ["开放", "社区"] : i < 3 ? ["规划"] : ["维护"];
  });
  const source1 = base("source-1", "来源一 · 三月居民会议纪要");
  source1.content.blocks = [
    paragraph(
      "s1",
      "本次会议确认社区花园试点，并安排步道观察、种植试验与每月开放讨论。",
    ),
  ];
  const source2 = base("source-2", "来源二 · 六月开放公告");
  source2.content.blocks = [
    paragraph(
      "s2",
      "社区花园于六月一日开放。步道、休息区与种植区完成检查，后续维护由居民小组轮值。",
    ),
  ];
  const data = collection([article, source1, source2]);
  data.entities = [
    { id: "residents", name: "居民小组" },
    { id: "volunteers", name: "志愿者" },
  ];
  article.content.blocks.forEach((b, i) => {
    b.entityIds =
      i === 7
        ? ["residents", "volunteers"]
        : [0, 1, 5].includes(i)
          ? ["residents"]
          : [3, 4].includes(i)
            ? ["volunteers"]
            : [];
  });
  data.citations = [0, 7].map((pos, i) => {
    const b = article.content.blocks[pos],
      text = b.parts[0].text!,
      start = text.indexOf(`[${i + 1}]`);
    return {
      id: `cite-${i + 1}`,
      anchor: {
        itemId: article.id,
        blockId: b.id,
        partIndex: 0,
        range: { start, end: start + 3 },
      },
      target: {
        kind: "block" as const,
        itemId: `source-${i + 1}`,
        blockId: `s${i + 1}`,
      },
    };
  });
  return data;
}
export function chatScenario(): TextCollection {
  const chat = base("chat", "选择一次周末活动");
  chat.kind = "thread";
  const messages: [string, string | undefined, string, string][] = [
    ["m1", undefined, "user", "周末想安排一次社区活动，可以给我两个方案吗？"],
    [
      "m2",
      "m1",
      "assistant",
      "方案 A 是花园种植，方案 B 是室内读书会。两者都可以让第一次参加的邻居轻松加入。",
    ],
    ["m3", "m2", "user", "展开方案 A，告诉我如何准备。"],
    [
      "m4",
      "m3",
      "assistant",
      "准备种子、手套和小铲子。先安排十分钟介绍，再分组种植，最后一起记录每组的观察。",
    ],
    ["m5", "m2", "user", "如果选读书会，有哪些不同形式？"],
    [
      "m6",
      "m5",
      "assistant",
      "形式 B1：每个人带一段喜欢的文字，依次朗读，再用一句话分享感受。",
    ],
    [
      "m7",
      "m5",
      "assistant",
      "形式 B2：共同阅读一篇短文，围绕两个问题交流，结束时留下下次想读的主题。",
    ],
  ];
  chat.content = {
    structure: "tree",
    activeLeafId: "m4",
    blocks: messages.map(([id, parentId, role, text], i) => ({
      id,
      kind: "message",
      parentId,
      role,
      parts: [{ type: "text", text }],
      times: { created_time: at(`2026-06-02T10:0${i}:00+10:00`) },
    })),
  };
  chat.content.blocks[3].parts.push({
    type: "tool_result",
    raw: { materials: ["seeds", "gloves"] },
  });
  const data = collection([chat]);
  data.entities = [
    { id: "garden", name: "花园种植" },
    { id: "reading", name: "读书会" },
  ];
  chat.content.blocks.forEach((b, i) => {
    b.entityIds =
      i === 1
        ? ["garden", "reading"]
        : i === 2 || i === 3
          ? ["garden"]
          : i >= 4
            ? ["reading"]
            : [];
    b.topics = i < 2 ? ["活动规划"] : i < 4 ? ["种植"] : ["阅读"];
  });
  return data;
}
export function eventsScenario(): TextCollection {
  const notice = base("notice", "09:00 · 发布维护通知");
  notice.kind = "event";
  notice.topics = ["公告"];
  notice.times.real_time = at("2026-06-03T09:00:00+10:00");
  notice.content.blocks = [
    paragraph(
      "body",
      "已向居民发布维护通知。上午的步道暂时关闭，请使用东侧入口。",
    ),
  ];
  const work = base("maintenance", "10:00–12:00 · 维护步道");
  work.kind = "event";
  work.topics = ["维护", "社区"];
  work.times.real_time = {
    kind: "interval",
    start: Date.parse("2026-06-03T10:00:00+10:00"),
    end: Date.parse("2026-06-03T12:00:00+10:00"),
  };
  work.content.blocks = [
    paragraph(
      "body",
      "检查排水并修复路面。此次维护持续两个小时，期间记录每一处修复的位置。",
    ),
  ];
  const unknown = base("inspection", "时间待定 · 后续检查");
  unknown.kind = "event";
  unknown.topics = ["维护"];
  unknown.times.real_time = null;
  unknown.content.blocks = [
    paragraph("body", "等待下一次降雨后检查排水效果，具体时间尚未确定。"),
  ];
  const followup = base("followup", "11:00–12:30 · 志愿者交接");
  followup.kind = "event";
  followup.topics = ["社区"];
  followup.times.real_time = {
    kind: "interval",
    start: Date.parse("2026-06-03T11:00:00+10:00"),
    end: Date.parse("2026-06-03T12:30:00+10:00"),
  };
  followup.content.blocks = [
    paragraph(
      "body",
      "志愿者在维护过程中完成交接，记录已修复区域和后续观察安排。",
    ),
  ];
  const data = collection([notice, work, followup, unknown]);
  data.entities = [
    { id: "path", name: "步道" },
    { id: "team", name: "志愿者小组" },
  ];
  notice.entityIds = ["path"];
  work.entityIds = ["path", "team"];
  followup.entityIds = ["team"];
  unknown.entityIds = ["path"];
  data.relations = [
    {
      id: "r-notice",
      source: "notice",
      target: "maintenance",
      kind: "announces",
      directed: true,
      provenance: "source",
      evidence: ["维护通知对应本次步道维护。"],
    },
    {
      id: "r-followup",
      source: "maintenance",
      target: "followup",
      kind: "associated",
      directed: false,
      provenance: "source",
      evidence: ["维护记录包含志愿者交接。"],
    },
    {
      id: "r-inspection",
      source: "maintenance",
      target: "inspection",
      kind: "follow-up",
      directed: true,
      provenance: "source",
      evidence: ["维护后安排排水检查，时间待定。"],
    },
  ];
  return data;
}
