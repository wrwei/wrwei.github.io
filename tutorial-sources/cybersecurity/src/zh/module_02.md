---
title: 一个密码能撑多久？
part: 1
minutes: 85
needs: "模块 1、[幂](../precalculus/module_07_ZH.html#powers)、[计算机科学基础模块 3](../cs/module_03_ZH.html) 中的 Python 字典"
lead: 附近一家自行车俱乐部丢了密码表。表里的六个密码，有四个立刻就能读出来。我们有两名志愿者也是那里的会员。
goals:
  - 区分在登录页面上猜密码和拿着偷来的表猜密码
  - 用合适的方式存放密码，使偷来的表泄露得尽量少
  - 说明第二因素能挡住什么，又挡不住什么
---

## 猜密码的两个地方 {#places}

Ana 是我们的志愿者。有人想得到 Ana 的密码，可以在两个地方猜。

在**登录页面**上，每次猜测都要经过我们的服务器。我们可以计数，也可以让它慢下来，例如每个账户每小时最多 100 次。在那里猜密码，需要耐心。

拿着**偷来的表**，就没有人计数了。服务器用来核对密码的东西，小偷手里有一份，可以在自己家的电脑上慢慢试。如果那张表做得马虎，一块好的显卡每秒能试[大约两百亿次](https://hashcat.net/forum/post-56468.html)。这一课按每秒一百亿次计算。

两者相差 3,600 亿倍。所以同一个密码，在前一种情况下可能够用，在后一种情况下却一文不值。

```check
same(10**10/Rational(100,3600),360*10**9)
```

## 绝不存放密码本身 {#hash}

服务器不需要知道密码。它可以为每个密码存一枚“指纹”。SHA-256 之类的**散列函数**（也叫哈希函数），能把任何文本变成 256 个比特。同样的文本总是得到同样的比特。文本稍有改动，就有大约一半的比特会变，而且没有人知道怎样切实可行地从比特倒推出文本。登录时，服务器计算所输入内容的散列，再与存着的那个比较。

自行车俱乐部正是这样做的，却还是丢了四个密码。怎么回事？

::: compute 读一张偷来的表
```python
import hashlib

def quick(password):
    return hashlib.sha256(password.encode()).hexdigest()

# All people and passwords are made up. The thief sees only the names and the hashes.
stolen = {name: quick(password) for name, password in (
    ("Ana", "sunshine1"), ("Kim", "qwerty123"), ("Leo", "sunshine1"),
    ("Pia", "T7#pLw9!xQ"), ("Hal", "river candle moss orbit"), ("Tom", "repaircafe"))}
for name, code in stolen.items():
    print(f"{name:5}{code[:16]}...")

words = ["123456", "password", "qwerty123", "sunshine1", "iloveyou", "repaircafe"]
known = {quick(word): word for word in words}
found = {name: known[code] for name, code in stolen.items() if code in known}
print(len(words), "hashes calculated, found:", found)
```
```output
Ana  284fff3bd254b48c...
Kim  daaad6e5604e8e17...
Leo  284fff3bd254b48c...
Pia  fd97acd213a1c32c...
Hal  85ce02f0cf46d45e...
Tom  f0e188d06408e873...
6 hashes calculated, found: {'Ana': 'sunshine1', 'Kim': 'qwerty123', 'Leo': 'sunshine1', 'Tom': 'repaircafe'}
```
没有人从散列倒推出密码。小偷是正着走的：从一份常见密码的清单算出它们的散列，再去表里查。Ana 和 Leo 的散列甚至完全相同，所以从表上就能看出两人用的是同一个密码。

有两处改动能让这件事变难。第一，给每个人加一份**盐**，也就是与散列存在一起、并混入散列的一段随机文本。这样，相同的密码会得到不同的散列，事先算好的清单也就没用了，每个词都得针对每个人重新试一遍。第二，使用**故意很慢**的散列。下面的函数会把自己的工作重复 600,000 次。

```python
import secrets
from hmac import compare_digest

ROUNDS = 600_000

def store(password):
    salt = secrets.token_bytes(16)
    return salt, ROUNDS, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ROUNDS)

def check(password, entry):
    salt, rounds, code = entry                  # keep the rounds too, they will grow over the years
    # compare_digest takes equally long for every wrong hash, see Module 3
    return compare_digest(code, hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds))

ana, leo = store("sunshine1"), store("sunshine1")
print("same password, same hash:", ana[2] == leo[2])
print("right and wrong password:", check("sunshine1", ana), check("sunshine2", ana))
print(f"work for {len(words)} words and {len(stolen)} people")
print(f"  plain hash     {len(words):>12,}")
print(f"  with salt      {len(words)*len(stolen):>12,}")
print(f"  salt and slow  {len(words)*len(stolen)*ROUNDS:>12,}")
```
```output
same password, same hash: False
right and wrong password: True False
work for 6 words and 6 people
  plain hash                6
  with salt                36
  salt and slow    21,600,000
```
:::

一次登录，慢速散列只让我们的服务器多花零点几秒。小偷却要为每一次猜测付出这个代价。600,000 这个数来自 [OWASP 关于存放密码的建议](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。它的首选是名为 Argon2id 的函数，这个函数还需要大量内存，更难用显卡加速。Python 标准库里没有它，但有第二选择 `hashlib.scrypt`。在真实项目中，请使用经过检验的登录库，不要自己写。

## 多长才够长？ {#time}

假设密码是从 $N$ 种可能中随机抽取的。平均来说，试到一半就会猜中。每秒猜 $r$ 次，需要 $N/(2r)$ 秒。

::: example 三种猜法
八个随机小写字母有 $26^8\approx2.1\cdot10^{11}$ 种可能。如果偷来的表用的是普通散列，大约 10 秒就会被猜出。慢速散列每秒只允许 $10^{10}/600{,}000\approx17{,}000$ 次猜测，10 秒就变成了 73 天。（每一轮的花费比一次普通散列略多，所以实际时间还要更长。）在登录页面上，则要 120,000 年。
```check
N_ = 26**8; rounds(N_/1e11,'2.1'); rounds(N_/2/1e10,'10'); rounds(1e10/6e5/1000,'17'); rounds(N_/2/(1e10/6e5)/86400,'73')
rounds(N_/2/(100/3600)/86400/365.2425/10000,'12')
```
:::

| 密码 | 登录页面 | 被偷，普通散列 | 被偷，慢速散列 |
| --- | --- | --- | --- |
| 最常见的 10,000 个之一 | 2 天 | 不到百万分之一秒 | 0.3 秒 |
| 8 个随机小写字母 | 120,000 年 | 10 秒 | 73 天 |
| 从 7,776 个词中随机抽取 4 个 | 20 亿年 | 2 天 | 3,500 年 |
| 15 个随机小写字母 | 长得多 | 2,700 年 | 16 亿年 |

```check
yr_ = 86400*365.2425; slow_ = 1e10/6e5; page_ = 100/3600
rounds(1e4/2/page_/86400,'2'); holds(1e4/2/1e10<1e-6); rounds(1e4/2/slow_,'0.3')
rounds(7776**4/2/page_/yr_/1e9,'2'); rounds(7776**4/2/1e10/86400,'2'); rounds(7776**4/2/slow_/yr_/100,'35')
rounds(26**15/2/1e10/yr_/100,'27'); rounds(26**15/2/slow_/yr_/1e9,'1.6')
```

看第一行：不管怎样存放，都帮不了常见密码多少。看最后一行：长度胜过花招。不过，除第一行之外，其余各行都假定密码是随机抽取的。一个人想一个词，加上一个数字，再把 `a` 换成 `@`，这种做法早有成千上万的人用过，清单里都有。

::: widget name=password-time
面对偷来的、用慢速散列的表，多少个随机小写字母能撑过一年？多少个词能撑过一年？再换成普通散列。（慢速散列需要九个字母或四个词，普通散列需要十三个字母或五个词。）
:::

## 一个长密码，用在两个地方 {#reuse}

假设 Hal 选了 30 个随机字母，在自行车俱乐部和我们的咖啡馆都用它。如果俱乐部没有做任何散列就存了下来，小偷直接就能读到。那么在我们的登录页面上，第一次猜就猜中了。再长也防不住这种情况。拿偷来的密码到别的网站去试，叫做**撞库**，而且有程序在大规模地这样做。

所以，最好的密码是谁也不用记住的密码：每个网站都不同，由**密码管理器**随机抽取。密码管理器是一种程序，用一个长密码把你的其他密码都保管起来，而且只在域名正确的页面上才会自动填写。那么我们该定什么规则呢？[美国标准机构 NIST](https://pages.nist.gov/800-63-4/sp800-63b.html) 几次修改了它的建议。2025 年的版本说：

- 如果密码是唯一的证明，至少 15 个字符；如果还有第二因素，至少 8 个字符，
- 把新密码与常见密码和已泄露密码的清单比对，
- 不规定必须有数字和符号，也不要求每隔几个月更换，
- 但只要有迹象表明密码已被他人掌握，就立刻更换。

## 有效期只有半分钟的验证码 {#second}

第二因素要的是另一样东西，例如手机上的验证码。服务器和手机共享一把密钥，那是机主当初扫描一个二维码时存进手机的。两边都用密钥和时间算出一个散列，再从中取出六位数字。时间以 30 秒为一步。

::: compute 由密钥和时钟得出六位数字
```python
import hmac

def code(key, seconds):
    steps = (seconds//30).to_bytes(8, "big")           # the time in steps of 30 s
    digest = hmac.new(key, steps, "sha1").digest()     # a hash with a secret key, see Module 3
    start = digest[-1] & 15                            # the last half byte says where to read
    # Turn four bytes into a whole number and keep its last six digits.
    return f"{(int.from_bytes(digest[start:start + 4], 'big') & 0x7fffffff) % 10**6:06}"

key = b"a key for Ana only"
for seconds in (0, 29, 30, 59, 60):
    print(f"{seconds:3} s  {code(key, seconds)}")
```
```output
  0 s  329696
 29 s  329696
 30 s  658046
 59 s  658046
 60 s  848016
```
:::

```check
import hmac
def code_(key_, s_, n_=8):
    d_ = hmac.new(key_,(s_//30).to_bytes(8,'big'),'sha1').digest(); i_ = d_[-1]&15
    return f"{(int.from_bytes(d_[i_:i_+4],'big')&0x7fffffff)%10**n_:0{n_}}"
holds([code_(b'12345678901234567890',s_) for s_ in (59,1111111109,1111111111,1234567890,2000000000,20000000000)]==['94287082','07081804','14050471','89005924','69279037','65353130'])
```

这就是 [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) 的方法，大多数验证码应用都用它。偷来或猜中的密码，现在就没什么用了，因为小偷还需要这半分钟的验证码。每个验证码，服务器应该只接受一次。另外，服务器必须能读出这些密钥，所以它们不能与密码放在同一张表里。

它并不能挡住一切。假设 Ana 收到一条消息，里面的链接指向我们登录页面的仿冒品。这类假消息叫做**网络钓鱼**。Ana 输入了密码和验证码。仿冒页面在几秒钟之内把两者转给我们真正的页面，小偷就进来了。验证码证明 Ana 手里有手机，却不能证明 Ana 正在看哪个页面。**通行密钥**可以做到，[模块 3](module_03_ZH.html#names) 会说明怎样做到。在咖啡馆用上它之前，有一条规则很管用：从自己的书签打开登录页面，绝不从消息里打开。

## 练习 {#exercises}

:::: exercise 四位数字 {#ex-2-1} ★
咖啡馆的钱箱上有一把密码锁，密码是四位随机数字。如果每 5 秒试一组，平均需要多久才能打开？银行卡的密码也是几位数字，为什么在那里就够用了？
::: solution
一共有 10,000 组，试一半需要 $5{,}000\cdot5=25{,}000$ 秒，将近 7 小时。银行卡输错几次就会被锁住。如果密码是四位，允许试三次，猜中的机会是万分之三。数字本身并没有更强，只是有人在计数。
```check
same(5000*5,25000); rounds(25000/3600,'6.9'); same(Rational(3,10**4),3/Integer(10000))
```
:::
::::

:::: exercise 盐有多大用处 {#ex-2-2} ★★
一张表里有 1,000 名会员。小偷用 10,000 个常见词去试所有人。没有盐时要算多少次普通散列？有盐时呢？按每秒一百亿次，这两种情况各要多久？如果既有盐，又用慢速散列，又要多久？
::: solution
没有盐时，算 10,000 次就够对付所有人，只要百万分之一秒。有盐时要算 $1{,}000\cdot10{,}000=10$ 个百万，也就是一千万次，但仍然只要千分之一秒。用慢速散列，小偷每秒只能试大约 17,000 个词，需要 10 分钟。所以光有盐还不够。而且，再好的表也救不了密码本来就在清单上的会员。
```check
same(1000*10000,10**7); same(Rational(10**7,10**10),Rational(1,1000)); same(Rational(10**4,10**10),Rational(1,10**6)); same(Rational(10**7)/(Rational(10**10,600000)),600)
```
:::
::::

:::: exercise 修补一张旧表 {#ex-2-3} ★★★
自行车俱乐部仍然有一张用普通散列的表，而且不知道会员的密码。会员一年才登录一次。想个办法，今晚就把整张表保护起来。之后登录时该怎样核对？
::: solution
把旧的散列当作密码来对待。为每名会员抽取一份盐，对普通散列再算一次慢速散列，把盐和慢速散列存下来，并删除普通散列。登录时，先算出所输入内容的普通散列，再对它算慢速散列。有人登录成功时，服务器在那一刻知道了密码，可以改用新方式存放。每名会员还必须换一个新密码，而不只是密码已被猜出的那四个人。小偷手里有全部旧散列，还会在家里继续猜。新表挽回不了这一点。备份里的旧表也要同样处理。
```check
import hashlib
plain_ = hashlib.sha256(b'sunshine1').hexdigest(); salt_ = b'x'*16
new_ = hashlib.pbkdf2_hmac('sha256',plain_.encode(),salt_,1000)
try_ = lambda p_: hashlib.pbkdf2_hmac('sha256',hashlib.sha256(p_).hexdigest().encode(),salt_,1000)==new_
same([try_(b'sunshine1'),try_(b'sunshine2')],[True,False])
```
:::
::::

:::: exercise 猜验证码 {#ex-2-4} ★★
各处的时钟略有出入，所以我们的服务器接受当前半分钟的验证码，也接受前后各半分钟的验证码。有人已经有了密码，开始猜验证码。试五次，猜中的可能性有多大？如果允许每小时试 100 次，日夜不停，试上一年呢？
::: solution
任何时刻，一百万个验证码中都有三个是对的。试五次，猜中的概率约为 $5\cdot3/10^6=0.0015\%$。一年 8,760 小时，可以试 876,000 次，全部猜错的概率是 $(1-3/10^6)^{876{,}000}\approx7\%$。所以小偷有 93% 的机会进来。只有在有人计数时，六位数字才够用。输错几次就应该锁住第二步，并通知账户的主人，因为能走到这一步的人，已经知道密码了。
```check
rounds(100*(1-(1-3e-6)**5),'0.0015'); same(8760*100,876000); rounds(100*(1-3e-6)**876000,'7'); rounds(100-100*(1-3e-6)**876000,'93')
```
:::
::::

:::: exercise 墙上的五条规则 {#ex-2-5} ★★
咖啡馆墙上有张旧海报，上面说：密码必须含有数字和符号，最多 12 个字符，每 90 天必须更换，不准粘贴到页面里，不准告诉任何人。哪些规则应该去掉，为什么？
::: solution nocheck
只有最后一条应该留下。要求数字和符号，结果就是 `Sunshine1!`，它早就在清单上。最多 12 个字符，恰恰禁止了那些能撑得久的长密码。定期更换，结果就是 `Sunshine1!` 之后来个 `Sunshine2!`。不准粘贴，密码管理器就没法用了。新规则可以是：使用密码管理器，每个网站用不同的密码，加上第二因素，并且有理由时才更换。
:::
::::

## 自测 {#quiz}

```quiz
? 盐能防止什么？
- [ ] 有人在登录页面上猜中常见密码
- [x] 算好一份散列清单，就能一次对付所有会员
- [ ] 密码表被偷走
> 盐就存在散列旁边，小偷看得到。但每名会员都得单独去攻。

? Hal 在自行车俱乐部和我们的咖啡馆用的是同一个密码，30 个随机字母。俱乐部没有做散列就存了它，后来又丢了。它在我们这里能撑多久？
- [ ] 几十亿年
- [ ] 只要我们的散列够慢，就一直撑得住
- [x] 猜一次
> 长度能防猜测。但在别处能直接读到的密码，谁也不用去猜。

? Ana 在仿冒的登录页面上输入了密码和验证码。会发生什么？
- [ ] 什么也不会发生，因为验证码保护了 Ana。
- [x] 仿冒页面可以把两者转给真正的页面，在验证码过期之前登录。
- [ ] 仿冒页面只拿到了密码。
> 验证码说明 Ana 手里有手机，却没有说明是哪个页面在要它。
```
