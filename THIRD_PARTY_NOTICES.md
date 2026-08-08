# 第三方数据与许可声明

本项目的原创源代码采用 [MIT License](LICENSE)。MIT License 不会替代下列第三方数据、服务及相关权利各自适用的条款。

## world-cities

四时小路模式会从 `joelacus/world-cities` 下载 `world_cities_15000.json`，用于将动态经度匹配为便于理解的城市名称。

- 项目：https://github.com/joelacus/world-cities
- 数据文件：https://github.com/joelacus/world-cities/blob/main/world_cities_15000.json
- 许可：Creative Commons Attribution 4.0 International（CC BY 4.0）
- 许可证全文：https://creativecommons.org/licenses/by/4.0/
- 上游数据：GeoNames

本项目对该数据进行的处理仅包括筛选必要字段、按经度差匹配城市，以及在浏览器本地缓存结果。

## GeoNames

`world-cities` 使用 GeoNames 作为城市名称、经纬度等基础数据的来源。

- 网站：https://www.geonames.org/
- 数据导出与许可说明：https://www.geonames.org/export/
- 许可：Creative Commons Attribution 4.0 International（CC BY 4.0）

署名：城市地理数据由 GeoNames 提供。

## OpenStreetMap 与 Nominatim

本项目使用 OpenStreetMap Foundation 提供的公共 Nominatim 反向地理编码服务，优先查询城市的中文名称。

- OpenStreetMap 版权与许可：https://www.openstreetmap.org/copyright
- Nominatim 使用政策：https://operations.osmfoundation.org/policies/nominatim/
- 数据许可：Open Data Commons Open Database License 1.0（ODbL 1.0）
- ODbL 全文：https://opendatacommons.org/licenses/odbl/1-0/

署名：© OpenStreetMap contributors。

为了减少公共服务负担，本项目限制请求频率，并将成功查询的中文名称缓存在浏览器本地。若服务不可用，扩展会保留原始名称或使用已有缓存，不会持续重试。

## 名称、角色设定与作品标题

本项目是非官方粉丝作品，与灰泽满 Hazel、四时小路 Komichi、相关运营方、哔哩哔哩以及电影《你那边几点》的权利方均无隶属、授权或背书关系。

角色名称、角色设定、平台名称及作品标题的相关权利归各自权利人所有。本项目引用这些名称仅用于说明扩展功能、粉丝创作背景和文案灵感，不主张对其拥有权利。
