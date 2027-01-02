---
title: Where is the pot from here?
part: 1
minutes: 50
needs: "[distances between points](../precalculus/module_04_EN.html#distance), [sine and cosine](../precalculus/module_05_EN.html#unit), Python functions"
lead: The camera on the cart finds a pot two metres ahead and half a metre to the left. If you simply add these numbers to the cart’s position, you look in the wrong place. The pot is almost three metres away from there.
goals:
  - Say which frame a position or a heading belongs to
  - Carry a position through a chain of frames, forwards and backwards
  - Subtract and average headings without losing a full turn
---

## A position needs a frame {#frames}

The greenhouse club wants its pots watered at night and has built a small cart. The pots stand on benches, which are long tables for plants. Two wheels drive the cart, one on each side, and a small free wheel, a castor, keeps it level. A camera looks for the pots, and an arm holds a nozzle over them.

The cart stands at (3, 1) on the map. From a picture, its program has worked out that a pot is 2 m ahead of the cart and 0.5 m to its left. Where is the pot on the map? Write down an answer before you read on.

Adding gives (5, 1.5). That would be right if “ahead” meant east. But this cart faces north.

A **frame** is an origin with two axes at right angles. Two numbers say where something is only when you know their frame. This course starts with two frames.

| Frame | Origin | First number | Second number |
| --- | --- | --- | --- |
| Map | The tap in the south-west corner | Metres to the east, $x$ | Metres to the north, $y$ |
| Cart | Halfway between the two driven wheels | Metres ahead, $a$ | Metres to the left, $b$ |

The map frame stays where it is. The cart frame travels with the cart. Three numbers connect them. Two are the cart’s position $(x,y)$. The third is its **heading** $\theta$, the angle from east to “ahead”, counted anticlockwise. Together they are the **pose** of the cart. Ours is (3, 1, 90°). ROS, a widely used collection of robot software, [uses the same directions](https://github.com/ros-infrastructure/rep/blob/master/rep-0103.rst).

## Turn first, then shift {#compose}

On the map, one metre ahead of the cart is the arrow $(\cos\theta,\sin\theta)$. One metre to its left is the same arrow after a quarter turn, $(-\sin\theta,\cos\theta)$, as [Precalculus, Module 6](../precalculus/module_06_EN.html#addition) shows. Start at the cart, go $a$ along the first arrow and $b$ along the second. On the map you are then at

$$
\bigl(x+a\cos\theta-b\sin\theta,\;\;y+a\sin\theta+b\cos\theta\bigr).
$$

::: example The pot on the map
At 90° the arrows are $(0,1)$ and $(-1,0)$. Two metres along the first and half a metre along the second lead to $(3-0.5,\;1+2)=(2.5,3)$. The sum $(5,1.5)$ is 2.92 m away from there.
```check
def put_(a_, b_):
    return (a_[0]+b_[0]*cos(a_[2])-b_[1]*sin(a_[2]), a_[1]+b_[0]*sin(a_[2])+b_[1]*cos(a_[2]), a_[2]+b_[2])
half_ = Rational(1,2)
same(put_((3,1,pi/2),(2,half_,0))[:2],(Rational(5,2),3))
rounds(sqrt((5-Rational(5,2))**2+(Rational(3,2)-3)**2),'2.92')
```
:::

The camera does not sit at the origin of the cart. It is 0.3 m further ahead and turned 30° to the right, towards the benches. So the camera has a frame of its own, and its pose in the cart frame is (0.3, 0, −30°). To bring a pot from the camera frame to the map, apply the rule twice. The headings add up on the way.

Names keep the order right. Read `map_cart` as “the cart, given in the map frame”. Two poses can be chained when the names next to each other match, as in `map_cart` with `cart_camera`. The outer names tell you what comes out, here `map_camera`.

Now the camera reports another pot, 1.5 m ahead of the camera and 0.4 m to the camera’s left. The next script places this pot in three ways. The last two contain a mistake each. Which of them ends up farther from the right place? A pot has no front. Its third number is 0 only because `compose` wants three numbers, so ignore the heading printed for it.

::: compute One pot, placed three times
```python
from math import cos, sin, radians, degrees

def compose(a, b):
    """Pose b is given in frame a. Return it in the frame that a is given in."""
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading),
            heading + turn)

def show(name, pose):
    x, y, heading = pose
    print(f"{name:19} ({x:5.2f}, {y:5.2f})  heading {degrees(heading):4.0f}")

map_cart = (3, 1, radians(90))
cart_camera = (0.3, 0, radians(-30))
camera_pot = (1.5, 0.4, 0)

map_camera = compose(map_cart, cart_camera)
show("camera on the map", map_camera)
show("pot on the map", compose(map_camera, camera_pot))
show("mounting forgotten", compose(map_cart, camera_pot))
show("order swapped", compose(compose(cart_camera, map_cart), camera_pot))
```
```output
camera on the map   ( 3.00,  1.30)  heading   60
pot on the map      ( 3.40,  2.80)  heading   60
mounting forgotten  ( 2.60,  2.50)  heading   90
order swapped       ( 3.80,  0.87)  heading   60
```
Python’s `cos` and `sin` expect radians, so the script converts degrees on the way in and out.
:::

Forgetting the mounting moves the pot by 0.86 m, and swapping the order moves it by almost 2 m. Nothing in the output warns you. All three places lie inside the greenhouse.

```check
right_ = put_(put_((3,1,pi/2),(Rational(3,10),0,-pi/6)),(Rational(3,2),Rational(2,5),0))
forgot_ = put_((3,1,pi/2),(Rational(3,2),Rational(2,5),0))
swapped_ = put_(put_((Rational(3,10),0,-pi/6),(3,1,pi/2)),(Rational(3,2),Rational(2,5),0))
gap_ = lambda p_, q_: sqrt((p_[0]-q_[0])**2+(p_[1]-q_[1])**2)
rounds(gap_(right_,forgot_),'0.86')
rounds(gap_(right_,swapped_),'1.97')
```

Turning and then shifting is an [affine map](../linear-algebra/module_03_EN.html#affine), and software often stores a pose as one matrix. In three dimensions the headings become rotations, which no longer simply add. [Matrix Lie Groups, Module 8](../lie-groups/module_08_EN.html#group) gives the general rule.

::: widget name=two-frames
Here the cart stands at (3, 3). Turn it through a full circle. At which heading does plain addition give the right place? At which is it worst, and how far off is it then? Move the pot and check whether your answer still holds. (You should find 0° and 180°, where the error is twice the distance to the pot.)
:::

## The same question backwards {#inverse}

The tank is empty, and the cart has to go back to the tap at (0, 0), the origin of the map. Where is the tap as seen from the cart?

Now the map has to be given in the cart frame. That pose is the **inverse** of `map_cart`. On the way out you turned and then shifted. On the way back, undo the last step first. Shift back, which means subtract the cart’s position. From the origin that leaves the arrow $(-x,-y)$. Then turn back, which means turn this arrow by $-\theta$ with the rule from above. Since $\cos(-\theta)=\cos\theta$ and $\sin(-\theta)=-\sin\theta$, you get

$$
\bigl(-x\cos\theta-y\sin\theta,\;\;x\sin\theta-y\cos\theta,\;\;-\theta\bigr).
$$

The first two numbers say where the tap is. The third says how the map is turned as seen from the cart. The inverse also swaps the two names. `inverse(map_cart)` is `cart_map`.

::: example The tap from the cart
For the pose (3, 1, 90°) this gives (−1, 3, −90°). The tap is one metre behind the cart and three metres to its left. Check it by standing in the cart’s place. You face north. The tap is 3 m to the west, which is on your left, and 1 m to the south, which is behind you. East lies to your right, and that is what −90° says.
```check
def back_(p_):
    return (-p_[0]*cos(p_[2])-p_[1]*sin(p_[2]), p_[0]*sin(p_[2])-p_[1]*cos(p_[2]), -p_[2])
same(back_((3,1,pi/2)),(-1,3,-pi/2))
same(put_((3,1,pi/2),back_((3,1,pi/2))),(0,0,0))
```
:::

The inverse also tells the arm where to reach. What the camera saw was given in the camera frame, and those numbers go out of date as soon as the cart moves. The place on the map does not. So store the pot on the map, and ask for it in the cart frame when you need it. The answer is only as good as the cart’s own pose, both when it looked and when it asks. Module 2 shows what that pose is worth after a long drive.

::: compute Remember on the map, reach from the cart
```python
from math import cos, sin, radians

def compose(a, b):                            # as above
    x, y, heading = a
    ahead, left, turn = b
    return (x + ahead*cos(heading) - left*sin(heading),
            y + ahead*sin(heading) + left*cos(heading), heading + turn)

def inverse(pose):
    x, y, heading = pose
    return (-x*cos(heading) - y*sin(heading),
            x*sin(heading) - y*cos(heading), -heading)

map_cart = (3, 1, radians(90))
map_pot = compose(map_cart, (2, 0.5, 0))
print("pot on the map     %.2f %.2f" % map_pot[:2])
print("tap from the cart  %.2f %.2f" % inverse(map_cart)[:2])

map_cart = (2, 2.6, radians(0))               # the cart has driven on and faces east
print("pot from the cart  %.2f %.2f" % compose(inverse(map_cart), map_pot)[:2])
```
```output
pot on the map     2.50 3.00
tap from the cart  -1.00 3.00
pot from the cart  0.50 0.40
```
The pot is now half a metre ahead of the cart and 0.4 m to its left, within reach of the arm in Module 3.
:::

## A full turn changes nothing {#wrap}

The cart faces 350° and should face 10°. Subtract, and you get a turn of −340°, almost a full circle to the right. A turn of 20° to the left does the same. Headings start again after 360, like [a clock that wraps](../embedded-systems/module_03_EN.html#wrap), and the same remedy works. Add 180 to −340, which gives −160, and take the remainder on division by 360. In Python `-160 % 360` is 200. Subtract the 180 again and you have 20. The result always lies from −180 up to 180.

Averages suffer in the same way. Three looks at one sign on the wall give 358°, 2° and 6°. Their mean is 122°, a direction nobody saw. Average the arrows instead. Add up the sines and the cosines, then ask `atan2` for the direction of the sum. It uses the signs of both, because [one coordinate fits two directions](../precalculus/module_05_EN.html#angles).

::: compute Subtract and average headings
```python
from math import atan2, cos, sin, radians, degrees

def turn_to(target, heading):
    """The shortest turn in degrees, positive to the left."""
    return (target - heading + 180) % 360 - 180

def mean_heading(angles):
    north = sum(sin(radians(a)) for a in angles)
    east = sum(cos(radians(a)) for a in angles)
    return degrees(atan2(north, east))

print(10 - 350, turn_to(10, 350))
looks = [358, 2, 6]
print(sum(looks) / 3, round(mean_heading(looks), 1))
```
```output
-340 20
122.0 2.0
```
:::

Two opposite headings have no mean. Their arrows cancel, and `atan2` still returns some number. If the sum of the arrows is short compared with their count, the looks disagree, and no average will repair that.

## Exercises {#exercises}

:::: exercise Facing west {#ex-1-1} ★
The cart stands at (2, 4) and faces west. A pot is 1 m ahead and 1 m to the right. Where is it on the map? Solve it with a sketch first, then with the formula.
::: solution
Facing west, ahead is $(-1,0)$ and left is $(0,-1)$, so right is north. The pot is at $(1,5)$. In the formula take $\theta=180°$, $a=1$ and $b=-1$. That gives $(2-1,\;4+1)$.
```check
same(put_((2,4,pi),(1,-1,0))[:2],(1,5))
```
:::
::::

:::: exercise The way to the tap {#ex-1-2} ★
The cart stands at (4, 2) with a heading of 45°. How far ahead or behind and how far to the left or right is the tap? Check that the distance agrees with the map.
::: solution
The inverse pose gives $-4\cos45°-2\sin45°=-6/\sqrt2\approx-4.24$ ahead and $4\sin45°-2\cos45°=2/\sqrt2\approx1.41$ to the left. The tap is 4.24 m behind and 1.41 m to the left. Both ways the distance is $\sqrt{20}\approx4.47$ m. A turn and a shift never change a distance.
```check
same(back_((4,2,pi/4))[:2],(-6/sqrt(2),2/sqrt(2)))
rounds(6/sqrt(2),'4.24'); rounds(2/sqrt(2),'1.41'); rounds(sqrt(20),'4.47')
same((6/sqrt(2))**2+(2/sqrt(2))**2,20)
```
:::
::::

:::: exercise Two degrees of carelessness {#ex-1-3} ★★
The camera is screwed on 2° further to the left than the program believes. How far off is a pot that it sees 3 m away? The nozzle may miss by 5 cm at most. Up to which distance can you use the camera?
::: solution
The true pot and the believed pot are both 3 m from the camera, with 2° between them. Cut this thin triangle in half. Each half has a right angle, an angle of 1° and a long side of 3 m. So the gap is $2\cdot3\cdot\sin1°\approx0.105$ m. In general the gap is $2r\sin1°$, so 5 cm is reached at $r=0.05/(2\sin1°)\approx1.43$ m. An error in an angle grows with the distance. That will matter again in the next module.
```check
rounds(6*sin(pi/180),'0.105'); rounds(Rational(5,100)/(2*sin(pi/180)),'1.43')
```
:::
::::

:::: exercise Repeat a movement {#ex-1-4} ★★
The cart was at (1, 1) facing east. Now it is at (3, 2) facing north. Describe the movement in the frame of the first pose. Where does the cart end up if it makes the same movement once more?
::: solution
Chain the inverse of the first pose with the second pose. Since the first heading is 0, that is $(3-1,\;2-1,\;90°)=(2,1,90°)$. The cart went 2 m ahead and 1 m to the left and turned left by a quarter. From (3, 2, 90°) the same movement leads to $(3-1,\;2+2,\;180°)=(2,4,180°)$. The next module describes every movement of the wheels in this way.
```check
move_ = put_(back_((1,1,0)),(3,2,pi/2))
same(move_,(2,1,pi/2)); same(put_((3,2,pi/2),move_),(2,4,pi))
```
:::
::::

:::: exercise A tag on the wall {#ex-1-5} ★★★
A printed tag hangs at (4, 3) and faces west, so its pose on the map is (4, 3, 180°). In the cart frame the tag has the pose (2, 0.5, 180°). Call these `map_tag` and `cart_tag`. Write the cart’s pose on the map as a chain in which the neighbouring names match, and work it out.
::: solution
We want `map_cart` and have `map_tag`. Next to it must stand `tag_cart`, which is the inverse of `cart_tag`. So `map_cart = compose(map_tag, inverse(cart_tag))`. The inverse of (2, 0.5, 180°) is (2, 0.5, −180°). From the tag’s pose, 2 m “ahead” goes west and 0.5 m “left” goes south, which gives (2, 2.5) with the heading 0. So the cart stands at (2, 2.5) and faces east. Indeed the tag is then 2 m ahead and 0.5 m to the left. One look at a tag in a known place is enough to fix all three numbers. Systems such as [AprilTag](https://doi.org/10.1109/ICRA.2011.5979561) make such tags easy to find and tell apart.
```check
same(back_((2,half_,pi)),(2,half_,-pi))
same(put_((4,3,pi),back_((2,half_,pi))),(2,Rational(5,2),0))
same(put_((2,Rational(5,2),0),(2,half_,pi)),(4,3,pi))
```
:::
::::

## Check yourself {#quiz}

```quiz
? The cart stands at (5, 2) and faces west. A pot is 1 m to its left. Where is the pot on the map?
- [ ] (4, 2)
- [x] (5, 1)
- [ ] (5, 3)
> Facing west, left is south.

? You have `map_cart` and `cart_camera`. Which call gives the pose of the camera on the map?
- [x] `compose(map_cart, cart_camera)`
- [ ] `compose(cart_camera, map_cart)`
- [ ] `compose(inverse(map_cart), cart_camera)`
> The neighbouring names must match, and the outer names say what comes out.

? The camera points 1° further to the left than the program believes. Which pots are misplaced most?
- [ ] The nearest ones
- [x] The ones farthest away
- [ ] All by the same distance
> The same angle covers a longer distance farther out.

? Two looks at a sign give 355° and 15°. What should a program report as the mean?
- [ ] 185°
- [ ] 170°
- [x] 5°
> The two arrows lie 20° apart across east, and 5° is halfway between them.
```
