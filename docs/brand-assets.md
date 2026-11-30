# Structured Text 品牌资源

采用已确认的 C「一页多面」：三面连续折页、两条文字线与贯穿各面的连接线。主稿保持白色纸面；界面不对标志做拉伸、旋转或反相。

- `example/assets/brand/structured-text.svg`：常规主稿，纸面白色，外侧透明。
- `structured-text-small.svg`：同目录的小尺寸光学校正版。略微加粗路径，保留两条文字线和全部折面；界面品牌区使用此稿。
- `structured-text-mono.svg`、`structured-text-white.svg`：同目录的单色与反白版本，内部孔洞透明。
- `example/components/Brand.tsx`：Gallery、Reading Lab 与 Docs 共用的品牌区；链接回展示首页。
- `example/public/favicon.svg`：小尺寸稿置于白色圆角底，保证浅深色标签页中均可辨认。
- `example/public/favicon.png`、`favicon.ico`、`apple-touch-icon.png`：相应的 PNG、ICO 与触屏图标。

四个页面入口均声明 favicon。资源使用 Vite 的相对部署 base 构建，支持站点挂载在子目录。品牌组件属于展示站，不作为 React 库的公共 API。

SVG 是原生填充路径，不依赖字体、滤镜、描边、渐变、外部文件或嵌入位图。保持原有留白比例；常规稿建议 32px 以上，小尺寸使用 small。图标文件来源为已确认的矢量母版，PNG/ICO 由相同 SVG 渲染生成。
