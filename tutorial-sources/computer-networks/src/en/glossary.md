---
title: Glossary
lead: Follow the same bytes across different protocol layers.
---

## Frames and routes {#forward}

| English | 中文 | Meaning |
| --- | --- | --- |
| Frame | 帧 | Unit transferred over one link |
| Packet | 分组 | Network-layer unit carried across hops |
| Prefix | 前缀 | Fixed leading bits defining an address interval |
| Next hop | 下一跳 | Immediate neighbour selected for forwarding |
| Switch | 交换机 | Device forwarding frames within a link-layer domain |
| Router | 路由器 | Device selecting an outgoing path for network packets |
| Convergence | 收敛 | Routing state settling after a change |

## Transport and applications {#delivery}

| English | 中文 | Meaning |
| --- | --- | --- |
| ACK | 确认 | Reply indicating receipt according to protocol rules |
| Retransmission | 重传 | Sending the same pending data again |
| Flow control | 流量控制 | Limiting outstanding data to protect the receiver’s buffer |
| Congestion control | 拥塞控制 | Adjusting the sending rate or window to limit congestion along a path |
| Window | 窗口 | Bound on data allowed to remain outstanding |
| Goodput | 有效吞吐量 | New useful application data delivered per unit time |
| DNS | 域名系统 | Distributed naming system that can supply host addresses |
| Validator | 缓存验证器 | Information used to check whether a stored representation can be reused, such as an entity tag |
