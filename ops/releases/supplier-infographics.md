# 三张中文选厂图解的上线登记与列表位置

| 图解 | 官网路径 | 实际首次公开日期（北京时间） |
| --- | --- | --- |
| 卡簧、挡圈怕变形，淬火回火网带线怎么选？ | /zh/infographics/circlip-retaining-ring-mesh-belt-selection | 待上线回执 |
| 叉车式快速淬火炉怎么比入水时间？ | /zh/infographics/forklift-quench-water-entry-timing | 待上线回执 |
| 链片和销轴连续淬火回火，网带线厂家怎么选？ | /zh/infographics/chain-plates-pins-mesh-belt-selection | 待上线回执 |

**收录和日期。** 正式前台切换后，三个详情页允许索引，中文网址进入网站地图。日期取各页实际对外可访问的上线回执。没有日期凭据时，地图先列网址，日期留空。核回上线结果后，在相应官网版本中登记实际日期：

```text
node frontend/scripts/mesh-infographic-release-day.mjs --record-supplier-release <已审内容的完整提交号> <实际北京时间日期>
node frontend/scripts/mesh-infographic-release-day.mjs --check-supplier-release <已审内容的完整提交号> <同一日期>
```

日期格式为 YYYY-MM-DD。三页同日公开可一起登记。若只有部分页面已有凭据，在日期后仅列这些网址的最后一段。日期登记随官网版本生效后，逐页核正文、收录标记、正式网址和网站地图日期，将公开回读结果与上线回执放在一起。

**12 月 21 日字节复测。** 复测结束前，中文图文资料的“最新发布”和“推荐阅读”都保留原来的前 12 张。三张测试页“料盘和试产工件”“两台炉配两台冷却箱”“铜线卷 7.5 吨”分别在第 1 页第 8、9、10 位。三张新图接在八张叉车炉图解后面，占第 2 页第 3、4、5 位。

12 月 21 日之后，核到本轮测试结束的记录，再把这组三张图按上表顺序移到中文列表最前。只改展示顺序，复查电脑和手机的两种排序，并把正式前移的实际时刻加入试验改动记录。
