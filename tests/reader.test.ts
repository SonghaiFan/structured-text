import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TextProvider, TextScope, TextReader } from "../src/react";
import { createTextIndex, type TextCollection, type TextTarget } from "../src";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
function render(
  data: TextCollection,
  itemId?: string,
  selection?: TextTarget,
  filter = {},
) {
  return renderToStaticMarkup(
    React.createElement(TextProvider, {
      data,
      selection,
      children: React.createElement(TextScope, {
        ...(itemId
          ? { level: "blocks" as const, itemId }
          : { level: "items" as const }),
        filter,
        children: React.createElement(TextReader, {
          disclosure: "selected",
          presentation: itemId === "chat" ? "conversation" : "document",
        }),
      }),
    }),
  );
}
test("article reader renders exact citation labels without embedding preview in original text", () => {
  const html = render(articleScenario(), "article");
  assert.match(html, /引用 \[1\]：来源一/);
  assert.match(html, /引用 \[2\]：来源二/);
  assert.ok(!html.includes("本次会议确认社区花园试点"));
  assert.match(html, /aria-expanded="false"/);
});
test("reader shows selected off-path leaf, and prompts for ambiguous non-current branch", () => {
  const data = chatScenario();
  const initial = render(data, "chat");
  assert.ok(initial.includes("准备种子、手套"));
  assert.ok(!initial.includes("<p>形式 B1"));
  const alternate = render(data, "chat", {
    kind: "block",
    itemId: "chat",
    blockId: "m6",
  });
  assert.ok(alternate.includes("形式 B1"));
  assert.ok(
    !alternate.includes(
      'data-target="[&quot;block&quot;,&quot;chat&quot;,&quot;m4&quot;]',
    ),
  );
  const ambiguous = render(data, "chat", {
    kind: "block",
    itemId: "chat",
    blockId: "m5",
  });
  assert.match(ambiguous, /所选消息有多个后续分支/);
  assert.match(ambiguous, /选择分支 m6/);
  assert.match(ambiguous, /选择分支 m7/);
  delete data.items[0].content.activeLeafId;
  assert.match(render(data, "chat"), /请选择阅读分支/);
});
test("item disclosure reveals opaque content only when expanded; events retain explicit unknown times", () => {
  const data = chatScenario();
  assert.ok(!render(data).includes("<summary>tool_result"));
  assert.ok(
    render(data, undefined, { kind: "item", itemId: "chat" }).includes(
      "<summary>tool_result",
    ),
  );
  const events = render(eventsScenario(), undefined, {
    kind: "item",
    itemId: "maintenance",
  });
  assert.match(events, /此次维护持续两个小时/);
  assert.match(events, /Unknown time/);
  assert.match(
    render(eventsScenario(), undefined, undefined, { query: "absent" }),
    /没有匹配内容/,
  );
});
test("citation parser rejects overlapping ranges rather than duplicating text", () => {
  const data = articleScenario();
  const original = data.citations![0];
  data.citations!.push({ ...original, id: "overlap" });
  assert.throws(() => createTextIndex(data), /Overlapping citation/);
});
