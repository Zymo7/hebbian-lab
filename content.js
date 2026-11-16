/*
 * 内容维护入口。添加视频或日志后，提交到 GitHub 即可更新网站。
 * videos 示例与完整说明见 README.md。请使用 YYYY-MM-DD 格式的日期。
 */
window.RESEARCH_CONTENT = {
  updated: "2026-11-16",
  description: "记录连接如何形成、学习如何发生。在这里，保存赫布学习研究中的仿真、观察与思考。",
  about: "这是我的赫布学习研究档案，用来整理研究过程中的仿真视频、实验观察与阶段记录。希望每一次尝试都能被保存，也方便对这个方向感兴趣的人随时阅读。",
  videos: [
    {
      id: "plastic-circle-none",
      title: "圆形目标 · 无推力扰动",
      date: "2026-11-16",
      src: "./videos/plastic_circle_none.mp4",
      poster: "./assets/video-posters/plastic_circle_none.jpg",
      duration: "01:20",
      tags: ["圆形目标", "无扰动"],
      description: "圆形目标场景的参考录像，可与推力扰动版本对照观看。",
      parameters: [
        { label: "场景标记", value: "circle" },
        { label: "扰动标记", value: "none" },
        { label: "原始文件", value: "plastic_circle_none.mp4" }
      ],
      paragraphs: [
        "收录圆形目标场景下的仿真过程。可与「圆形目标 · 推力扰动」视频并列观察，记录不同扰动设置下的动态过程。",
        "场景名称与参数标记按原始文件名整理。此处日期为入档日期，具体实验设置与定量结果将在后续研究记录中补充。"
      ]
    },
    {
      id: "plastic-circle-push-mag2",
      title: "圆形目标 · 推力扰动",
      date: "2026-11-16",
      src: "./videos/plastic_circle_push_mag2.mp4",
      poster: "./assets/video-posters/plastic_circle_push_mag2.jpg",
      duration: "01:20",
      tags: ["圆形目标", "推力扰动"],
      description: "带推力扰动的圆形目标场景，保留原始强度标记 mag2。",
      parameters: [
        { label: "场景标记", value: "circle" },
        { label: "扰动标记", value: "push_mag2" },
        { label: "原始文件", value: "plastic_circle_push_mag2.mp4" }
      ],
      paragraphs: [
        "收录 circle 场景中带推力扰动的仿真录像，便于与无扰动版本对照观看。",
        "mag2 为原始文件中的参数标记。扰动的具体单位、施加时刻及学习参数尚未补充，不据此给出定量结论。此处日期为入档日期。"
      ]
    },
    {
      id: "plastic-stationary-push-mag2",
      title: "固定目标 · 推力扰动",
      date: "2026-11-16",
      src: "./videos/plastic_stationary_push_mag2.mp4",
      poster: "./assets/video-posters/plastic_stationary_push_mag2.jpg",
      duration: "01:20",
      tags: ["固定目标", "推力扰动"],
      description: "stationary 场景的推力扰动录像，保留原始标记 push_mag2。",
      parameters: [
        { label: "场景标记", value: "stationary" },
        { label: "扰动标记", value: "push_mag2" },
        { label: "原始文件", value: "plastic_stationary_push_mag2.mp4" }
      ],
      paragraphs: [
        "收录固定目标场景中的仿真过程，作为推力扰动实验的一条可视化记录。",
        "场景名称与参数标记按原始文件名整理，具体扰动设置与测量结果待补充。此处日期为入档日期。"
      ]
    },
    {
      id: "plastic-figure8",
      title: "八字轨迹 · 动态目标",
      date: "2026-11-16",
      src: "./videos/plastic_figure8.mp4",
      poster: "./assets/video-posters/plastic_figure8.jpg",
      duration: "01:20",
      tags: ["八字轨迹", "动态目标"],
      description: "figure8 场景的仿真录像，记录八字目标轨迹下的动态过程。",
      parameters: [
        { label: "场景标记", value: "figure8" },
        { label: "原始文件", value: "plastic_figure8.mp4" }
      ],
      paragraphs: [
        "收录 figure8 场景的仿真过程，用于整理不同目标轨迹下的可视化记录。",
        "场景名称按原始文件名整理。目标轨迹参数、学习设置及定量评价待补充。此处日期为入档日期。"
      ]
    },
    {
      id: "plastic-evader-v015",
      title: "逃逸目标 · v015",
      date: "2026-11-16",
      src: "./videos/plastic_evader_v015.mp4",
      poster: "./assets/video-posters/plastic_evader_v015.jpg",
      duration: "01:20",
      tags: ["逃逸目标", "动态目标"],
      description: "evader 场景的动态录像，保留原始速度标记 v015。",
      parameters: [
        { label: "场景标记", value: "evader" },
        { label: "速度标记", value: "v015" },
        { label: "原始文件", value: "plastic_evader_v015.mp4" }
      ],
      paragraphs: [
        "收录 evader 场景中的仿真过程，作为逃逸目标场景的可视化记录。",
        "v015 为原始文件中的速度标记，具体数值含义、单位及目标运动规则待补充。此处日期为入档日期。"
      ]
    }
  ],
  notes: [
    {
      id: "archive-start",
      title: "研究档案，从这里开始",
      date: "2026-11-16",
      category: "档案说明",
      summary: "为仿真视频、实验观察和研究思考建立一个可以持续更新的空间。",
      paragraphs: [
        "这个网站用于整理我的赫布学习研究过程。后续将在这里分享仿真视频、实验设置、观察记录与阶段性思考。",
        "每条实验记录可以包含研究问题、关键参数、视频与观察。尚未验证的想法会与实验结果分开说明，便于后续回顾和讨论。",
        "档案已收录首批 5 段仿真视频，覆盖圆形目标、八字轨迹、固定目标和逃逸目标场景。首页的神经连接图为概念示意，不代表实验结果。"
      ]
    }
  ]
};

