import { writeFile } from "node:fs/promises";
import {
  galleryEntries,
  galleryScope,
  galleryUsage,
} from "../example/gallery-catalog";
const scenes = ["article", "chat", "events"] as const;
const sections = galleryEntries.map((entry) => {
  const examples = scenes
    .filter((scene) => !entry.chatOnly || scene === "chat")
    .map((scene) => {
      const scope = galleryScope(scene, entry);
      const props =
        scope.level === "items"
          ? 'level="items"'
          : `level="blocks" itemId="${scope.itemId}"`;
      return `### ${scene}\n\n\`\`\`tsx\n<TextProvider data={collection}>\n  <TextScope ${props}>\n    ${galleryUsage(scene, entry.id)}\n  </TextScope>\n</TextProvider>\n\`\`\``;
    })
    .join("\n\n");
  return `## ${entry.title}\n\n${entry.group} · 形式：${entry.form} · 投影：${entry.projection} · 布局：${entry.layout}\n\n原渲染器：${entry.native}\n\n${examples}`;
});
await writeFile(
  "docs/gallery-api.md",
  `# Gallery 场景用法\n\n由 \`npm run docs\` 从当前 Gallery catalog 生成。组件均从 \`structured-text/react\` 导入，应用导入 \`structured-text/styles.css\`，并给阅读容器明确高度。以下片段放在 React 组件内；collection 使用 Gallery 对应场景 JSON，完整接入见 [3 分钟上手](getting-started.md)。\n\n${sections.join("\n\n")}\n`,
);
console.log(`Generated ${galleryEntries.length} current Gallery entries.`);
