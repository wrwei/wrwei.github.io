---
title: 这条消息是谁发的？
part: 2
minutes: 95
needs: "[模块 2 中的散列](module_02_ZH.html#hash)、[域名与 HTTPS](../cs/module_11_ZH.html#s5)"
lead: 一条消息告诉网站，17 号订单已经付款。这样的消息谁都能发。浏览器里的小锁图标，承诺的也比多数人以为的少。
goals:
  - 在校验和、消息认证码和签名之间作出选择
  - 防止一条旧消息被用第二次
  - 说明小锁图标承诺了什么，以及通行密钥为什么在仿冒页面上不起作用
---

## 谁都能写的消息 {#claim}

访客现在可以在咖啡馆的网站上订购备件。钱通过一家支付服务来收。有人付款后，支付服务会给我们的网站发一条短消息，例如 `payment=803;order=17;paid=2.00`。然后志愿者就把备件交给对方。

接收这些消息的地址，谁都能查到。那么，有人只付了两欧元，却发来 `payment=803;order=17;paid=20.00`，靠什么拦住呢？

在消息旁边附上散列，似乎有用。文本如果意外变了，散列就不一样，网站会发现。这就是**校验和**，用来发现损坏很合适。可是攻击者是有意为之。改动文本的人，会把新的散列也一起算好。计算散列不需要任何秘密，所以谁都能算。

## 有秘密，就不一样了 {#mac}

让支付服务和我们的网站共享一把密钥，并把它混进散列里。结果叫做**消息认证码**，简称 MAC。有密钥的人才算得出来，别人即使看过许多消息和它们的认证码也算不出来。常用的方法叫 [HMAC](https://www.rfc-editor.org/rfc/rfc2104)，Python 的标准库里就有。不要自创做法，例如把密钥放在文本前面，再一起算散列。用 SHA-256 这样做，别人即使不知道密钥，也能在消息末尾添加内容。

还有一个缺口。攻击者截获一条真消息后，可以原封不动地再发一次，它的认证码仍然正确。要防止这种**重放**，网站必须记住哪些付款已经入账。

脚本用四种方式保护消息，再拿四种可能收到的消息来试。每种方式会放过哪些？

::: compute 保护一条消息的四种方式
```python
import hashlib, hmac

KEY = b"known only to the payment service and to us"

def checksum(text):
    return hashlib.sha256(text.encode()).hexdigest()

def mac(text):
    return hmac.new(KEY, text.encode(), "sha256").hexdigest()

def website(protection):
    """Return a function that decides whether the website believes a message."""
    counted = set()
    def believes(text, code):
        if protection == "checksum" and code != checksum(text):
            return False
        if "MAC" in protection and not hmac.compare_digest(code, mac(text)):
            return False
        if "memory" in protection:
            payment = text.split(";")[0]
            if payment in counted:
                return False
            counted.add(payment)
        return True
    return believes

real, forged = "payment=803;order=17;paid=2.00", "payment=803;order=17;paid=20.00"
print("                  real  changed  changed, new hash  sent twice")
for protection in ("nothing", "checksum", "MAC", "MAC and memory"):
    believes = website(protection)
    code = checksum(real) if protection == "checksum" else mac(real)
    tries = (real, code), (forged, code), (forged, checksum(forged)), (real, code)
    answers = ["yes" if believes(*one) else "no" for one in tries]
    print(f"{protection:16}{answers[0]:>6}{answers[1]:>9}{answers[2]:>19}{answers[3]:>12}")
```
```output
                  real  changed  changed, new hash  sent twice
nothing            yes      yes                yes         yes
checksum           yes       no                yes         yes
MAC                yes       no                 no         yes
MAC and memory     yes       no                 no          no
```
:::

只有最后一行让真消息通过一次，其余全都拒绝。注意代码里的次序：网站先核对认证码，然后才记住编号。倒过来的话，攻击者可以发一条编号为 804 的假消息，之后真正的 804 号付款就会被拒绝。

对于长度相同的任何错误认证码，函数 `compare_digest` 花的时间都一样长。普通的比较遇到第一个不同的字符就可能停下，于是所花的时间会泄露猜测对了多少。

::: widget name=who-sent-it
选一种保护方式和一种攻击。校验和能挡住哪些攻击？哪一种只有记忆才能挡住？找出这里没有任何保护能挡住的那一种。（校验和只能挡住损坏。记忆能挡住重发的消息。密钥一旦被偷，哪种保护都没用。）
:::

## 只有一方掌握的秘密 {#sign}

用消息认证码时，双方持有同一把密钥。这带来两个后果。发生争执时，支付服务可以说消息是我们自己写的。我们也有密钥，所以谁也无法证明相反的情况。另外，如果十名志愿者都要核对司库发来的通知，十个人就都需要密钥，于是每个人都能伪造这样的通知。

**数字签名**使用一对彼此对应的密钥。司库用私钥签名，所有人都能用公钥核对签名，而谁也不能用公钥来签名。

这怎么做得到呢？有一种方法只需要散列函数，[Leslie Lamport 在 1979 年描述了它](https://www.microsoft.com/en-us/research/publication/constructing-digital-signatures-one-way-function/)。司库随机抽取 256 对很长的数，把它们保密，再把所有这些数的散列公布出去。要给一段文本签名，司库先算出它的散列，共 256 个比特。第 1 对数对应第 1 个比特，第 2 对对应第 2 个，依此类推。比特为 0，司库就亮出这一对的第一个数；为 1，就亮出第二个数。如果散列以 0 1 1 开头，亮出的就是第 1 对的第一个数，以及第 2 对和第 3 对的第二个数。任何人都能给亮出的数算散列，再与公布的散列比较。

::: compute 用散列函数签名
```python
import hashlib, random

rng = random.Random(1)          # so that every run is the same; a real key needs the module secrets

def sha(data):
    return hashlib.sha256(data).digest()

def new_keys():
    private = [(rng.randbytes(32), rng.randbytes(32)) for _ in range(256)]
    return private, [(sha(zero), sha(one)) for zero, one in private]

def bits(text):
    number = int.from_bytes(sha(text.encode()), "big")
    return [number >> i & 1 for i in range(256)]            # the 256 bits of the hash

def sign(private, text):
    return [pair[bit] for pair, bit in zip(private, bits(text))]

def check(public, text, signature):
    return all(sha(part) == pair[bit]
               for part, pair, bit in zip(signature, public, bits(text)))

private, public = new_keys()
note = "Gifts go to account 1234"
signature = sign(private, note)
changed = "Gifts go to account 9999"
missing = sum(a != b for a, b in zip(bits(note), bits(changed)))
print("note:", check(public, note, signature))
print("changed note:", check(public, changed, signature))
print("numbers the forger does not have:", missing)
```
```output
note: True
changed note: False
numbers the forger does not have: 131
```
:::

改过的通知有不同的散列，大约一半的比特不一样。对其中每一个比特，伪造者都需要那一对里的另一个数，而司库从未把它亮出来。

这样的密钥只能使用一次，[有一道练习](#ex-3-3)会说明原因。日常使用的签名，密钥很短，可以签任意多次，它们依靠的是数论中的难题。对你这个使用者来说，规则是一样的：保管好私钥，公布公钥，先核对签名，再相信文本。

## 这是谁的密钥？ {#names}

公钥只是一个数。谁说它属于咖啡馆？另一个签名说的。**证书**就是一份经过签名的声明，例如“这把公钥属于 repair-cafe.example”。浏览器自带一份机构名单，它接受这些机构的签名。这些机构会核实，申请证书的人确实控制着那个域名。

打开我们的页面时，服务器要证明自己持有地址栏中那个域名的私钥。此后，途中的任何人都不能读取或改动你发送的内容。**小锁图标**代表的就是这些，这已经不少了。（有些浏览器现在显示的是别的图标。）但它并没有说明这个域名的主人是否诚实，也没有说明这是不是你想去的那个域名。谁都能注册 `repair-cafe-login.example`，几分钟之内就为它拿到有效的证书。

假设 Ana 来到了那个页面。它也有小锁图标。Ana 输入密码和手机上的验证码，两者都被转给真正的页面，就像[模块 2](module_02_ZH.html#second) 里那样。人不擅长核对域名，计算机却很擅长，这就是**通行密钥**的思路。Ana 的手机为每个网站各生成一对新密钥，并与网站的域名存在一起。登录时，网站发来一个随机数，浏览器加上地址栏中的域名，手机对两者一起签名。

::: compute 通行密钥与域名不对的页面
```python
import hashlib, random

rng = random.Random(1)                          # a real key needs the module secrets

def sha(data):                                  # from here to check: as in the box above
    return hashlib.sha256(data).digest()

def new_keys():
    private = [(rng.randbytes(32), rng.randbytes(32)) for _ in range(256)]
    return private, [(sha(zero), sha(one)) for zero, one in private]

def bits(text):
    number = int.from_bytes(sha(text.encode()), "big")
    return [number >> i & 1 for i in range(256)]

def sign(private, text):
    return [pair[bit] for pair, bit in zip(private, bits(text))]

def check(public, text, signature):
    return all(sha(part) == pair[bit]
               for part, pair, bit in zip(signature, public, bits(text)))

REAL, FAKE = "repair-cafe.example", "repair-cafe-login.example"
private, public = new_keys()
telephone = {REAL: private}                     # one private key for each name

def answer(address_bar, number):
    """What the telephone sends for the page that the browser shows."""
    key = telephone.get(address_bar)
    return sign(key, f"{address_bar} {number}") if key else None

def log_in(number, reply):
    return reply is not None and check(public, f"{REAL} {number}", reply)

number = rng.randrange(10**12)                  # the real website asks with a random number
print("on the real page:", log_in(number, answer(REAL, number)))
print("fake page passes the number on:", log_in(number, answer(FAKE, number)))
telephone[FAKE] = new_keys()[0]                 # Ana even makes a passkey for the fake page
print("with a key for the fake page:", log_in(number, answer(FAKE, number)))
```
```output
on the real page: True
fake page passes the number on: False
with a key for the fake page: False
```
:::

仿冒页面得不到任何能用的东西。要么手机里没有对应那个域名的密钥，要么它签的是错误的域名，用的是我们网站不认识的密钥。有了通行密钥，Ana 再累也不会犯这个错。不过，网站之后必须不再接受密码和验证码，否则仿冒页面只要改为索取这两样就行了。随机数则解决了重放问题，因为旧的回答对不上新的随机数。通行密钥背后的标准叫 [WebAuthn](https://www.w3.org/TR/webauthn/)。我们的脚本里，每把密钥只用了一次。真正的通行密钥用的是另一类密钥，需要多少次就能签多少次。

## 练习 {#exercises}

:::: exercise 四件事，四种工具 {#ex-3-1} ★
为每件事选一种工具，并说明理由。(a) 查明一个大文件在 U 盘上有没有损坏。(b) 保护支付服务与网站之间的消息。(c) 让所有访客都能核对司库的公告。(d) 存放志愿者的密码。
::: solution nocheck
(a) 校验和就够了，因为意外不会重新计算散列。(b) 用共享密钥的消息认证码，再加上对付款编号的记忆。只有这两方需要核对。(c) 签名。两百名访客都能核对它，却都无法伪造它。(d) 为每个人加盐的慢速散列，就像模块 2 那样。普通的校验和只会便宜了偷表的人。
:::
::::

:::: exercise 短一点的认证码 {#ex-3-2} ★★
为了节省空间，有人只保留了认证码的前 32 位。攻击者每秒猜 100 次。平均多久就会有一条假消息通过？64 位够用吗？
::: solution
一共有 $2^{32}$ 种认证码，平均要试一半，需要 $2^{31}/100\approx21$ 个百万秒，也就是约两千一百万秒，大约 250 天。一个要运行多年的网站，不该依赖这个。64 位需要 $2^{63}/100$ 秒，大约 29 亿年。这里每次猜测都要经过我们的网站，谁也不能在家里加快速度。标准仍然要求至少保留散列的一半，这里是 128 位，所以最好保持完整。
```check
rounds(2**31/100/1e6,'21'); rounds(2**31/100/86400,'249'); rounds(2**63/100/86400/365.2425/1e9,'2.9')
```
:::
::::

:::: exercise 一把密钥，两份通知 {#ex-3-3} ★★★
司库用第二个脚本中的同一把密钥，签了两份不同的通知。平均来说，512 个保密的数中已经亮出了多少个？有人能用它们为自己选定的第三段文本签名的可能性有多大？签了三份通知之后，如果伪造者每秒试一百亿种文本变体，情况又如何？
::: solution
每一对中，第一份通知亮出一个数。第二份通知以 $\frac12$ 的概率亮出另一个。所以平均有 $256+128=384$ 个。对一段新文本来说，只有当两份通知亮出的都是另一个数时，这一对中需要的数才会缺失，概率为 $\frac14$。所以 256 个全都齐备的概率是 $(3/4)^{256}\approx10^{-32}$，毫无希望。签了三份通知之后，概率是 $(7/8)^{256}\approx1.4\cdot10^{-15}$，所以大约需要 $7\cdot10^{14}$ 种变体，按每秒一百亿种计算，约需 20 小时。签了四份之后，只要不到一秒。所以这样的密钥只能用一次。
```check
same(256+Rational(256,2),384); rounds((3/4)**256*1e32,'1.0'); rounds((7/8)**256*1e15,'1.4'); rounds((8/7)**256/1e14,'7.0'); rounds((8/7)**256/1e10/3600,'19'); holds((16/15)**256/1e10<0.01)
import hashlib, random
r_ = random.Random(3); known_ = []
for _ in range(400):
    a_, b_ = (int.from_bytes(hashlib.sha256(r_.randbytes(9)).digest(),'big') for _ in 'ab'); known_.append(256+bin(a_^b_).count('1'))
holds(383<sum(known_)/400<385)
```
:::
::::

:::: exercise 网站必须记多久？ {#ex-3-4} ★★
已入账付款的清单会不断增长。有人建议：每条消息都带上时间，网站拒绝超过五分钟的消息。这样网站可以忘记什么，又绝不能忘记什么？每分钟最多到达 40 条消息，清单会有多长？如果网站的时钟快了六分钟，会出什么问题？
::: solution
超过五分钟的消息反正会被拒绝，来自未来的消息也必须拒绝。所以五分钟之后，网站可以忘记自己见过哪些消息，最多只需记住 $5\cdot40=200$ 条。但它绝不能忘记哪些订单已经付款，这应该记在订单本身里。时间必须包含在受认证码保护的文本中，否则攻击者会写上新的时间。如果我们的时钟快了六分钟，每条真消息看起来都至少是六分钟之前的，都会被拒绝。所以要让时钟自动与时间服务器对准，并让支付服务带上新的时间重发，直到我们确认为止。如果第一条消息其实已经到了，那么订单早已标记为已付款，就不会重复计数。
```check
same(5*40,200)
```
:::
::::

:::: exercise 小锁图标说了什么 {#ex-3-5} ★
Ben 收到一条带链接的消息，看到页面上有小锁图标，就断定这个页面是安全的。请纠正这句话。Ben 该看什么？比起用眼睛看，还有什么更有帮助？
::: solution nocheck
小锁图标的意思是，连接通向地址栏中那个域名的主人，途中没有人能偷看。它没有说明这位主人是谁。Ben 应该把域名与自己预期的那个逐个字母比较。更有帮助的是不依赖眼睛：从自己的书签打开页面；让密码管理器填写密码，它只在域名正确时才会填写；或者使用通行密钥。
:::
::::

## 自测 {#quiz}

```quiz
? 攻击者改动了一条消息，也改了旁边的 SHA-256 校验和。接收方会发现什么？
- [x] 什么也发现不了，因为谁都能算出吻合的校验和。
- [ ] 会发现改动，因为 SHA-256 无法伪造。
- [ ] 会发现改动，但前提是消息很长。
> 校验和没有秘密，它发现的是意外。

? 一份公告要让 200 名访客都能核对，为什么消息认证码不合适？
- [ ] 它太慢。
- [ ] 它只能保护数字。
- [x] 能核对它的人，也都能伪造它。
> 核对认证码和制作认证码用的是同一把密钥。签名把两者分开了。

? 一个页面显示小锁图标。你能知道什么？
- [ ] 它的主人是诚实的。
- [x] 连接通向地址栏中那个域名的主人。
- [ ] 页面上不会有虚假的内容。
> 仿冒页面也可以为自己的域名拿到有效的证书。
```
