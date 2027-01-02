---
title: 术语表
lead: 课程中的词语，按出现的次序排列。链接指向每组词首次使用的地方。
---

## 入口 {#ways}

从[你会失去什么](module_01_ZH.html#assets)开始。

| English | 中文 | 含义 |
| --- | --- | --- |
| Integrity | 完整性 | 数据只由有权修改的人修改 |
| Confidentiality | 机密性 | 数据只由有权阅读的人阅读 |
| Availability | 可用性 | 需要的时候，服务就在那里 |
| Attack tree | 攻击树 | 画出通向一个目标的所有路径，标明“做到一样就行”和“必须都做到” |
| Plug-in | 插件 | 在网站内部运行的、别人写的小程序 |

## 密码 {#passwords}

看看[一张偷来的表](module_02_ZH.html#hash)会泄露什么。

| English | 中文 | 含义 |
| --- | --- | --- |
| Hash function | 散列函数 | 把任何文本变成固定数目的比特，没有切实可行的办法倒推回去 |
| Salt | 盐 | 为每个人抽取的随机文本，混入散列 |
| Slow hash | 慢速散列 | 把工作重复许多次的散列，使每次猜测都很昂贵 |
| Credential stuffing | 撞库 | 拿从一个网站偷来的密码，到另一个网站去试 |
| Password manager | 密码管理器 | 为每个网站生成并记住不同密码的程序 |
| Second factor | 第二因素 | 登录时的另一项证明，例如手机上的验证码 |
| Phishing | 网络钓鱼 | 索取秘密的假消息或仿冒页面 |

## 消息 {#messages}

查明[是谁写的](module_03_ZH.html#mac)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Checksum | 校验和 | 能发现意外损坏、却挡不住攻击的散列 |
| Message authentication code, MAC | 消息认证码 | 混入了共享密钥的散列 |
| Replay | 重放 | 把一条真消息再发一次 |
| Digital signature | 数字签名 | 用私钥制作，任何人都能用公钥核对 |
| Certificate | 证书 | 经过签名的声明，说明某把公钥属于某个域名 |
| Padlock | 小锁图标 | 表明连接通向地址栏中那个域名的主人 |
| Passkey | 通行密钥 | 某个网站专用的一对密钥，签名时把页面的域名也包括在内 |

## 数据与命令 {#commands}

看一个名字怎样[让命令提前结束](module_04_ZH.html#quote)。

| English | 中文 | 含义 |
| --- | --- | --- |
| Injection | 注入 | 本应是数据的文本被当成了命令 |
| Placeholder | 占位符 | 查询中的一个标记，它的值单独发送 |
| Cross-site scripting | 跨站脚本 | 一位访客的文本在另一位访客的浏览器里作为程序运行 |
| Escape | 转义 | 把在目的地有特殊含义的符号替换掉 |
| Property test | 性质测试 | 用许多随机输入，检验一个对所有输入都应成立的论断 |

## 权限 {#permissions}

[每一次](module_05_ZH.html#deny)都要问。

| English | 中文 | 含义 |
| --- | --- | --- |
| Authentication | 身份验证 | 查明来的是谁 |
| Authorisation | 授权 | 决定一个人可以做什么 |
| Deny by default | 默认拒绝 | 除非有规则说“可以”，否则就是“不” |
| Least privilege | 最小权限 | 只给工作所需的权限 |
| Session | 会话 | 从登录到退出之间的这段时间 |
| Blast radius | 影响范围 | 从一个被偷的账户出发可以够到的一切 |

## 警报与恢复 {#alarms}

选择[人们仍愿意看](module_06_ZH.html#base)的警报。

| English | 中文 | 含义 |
| --- | --- | --- |
| Log | 日志 | 记录谁在何时、从哪里做了什么 |
| Password spraying | 密码喷洒 | 用同一个常见密码去试许多账户 |
| False alarm | 误报 | 没有攻击，警报却响了 |
| Base rate | 基础比率 | 在考虑任何警报之前，一件事本来有多常见 |
| Backup | 备份 | 保存在别处、可以用来恢复数据的副本 |
| Defence in depth | 纵深防御 | 多项措施并用，一项失效时另一项还能顶住 |
