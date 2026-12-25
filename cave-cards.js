/* Caveman Poets cards. One card per line:  word | phrase | 단어 | 구절
   The word is worth 1 point, the phrase 3. Add your own lines under any pack. */
window.CAVE_CARDS = (function () {
  const PACKS = {};
  const pack = (id, en, ko, list) => PACKS[id] = { en, ko, cards: list.trim().split('\n').map(l => l.split('|').map(s => s.trim())) };

pack('animals', '🐘 Animals', '🐘 동물', `
dog|hot dog stand|개|개 산책
cat|cat nap on the couch|고양이|고양이 세수
fish|fish out of water|물고기|물 밖에 난 물고기
bird|early bird|새|아침형 새
horse|rocking horse|말|흔들 목마
cow|holy cow|소|얼룩 젖소
pig|piggy bank|돼지|돼지 저금통
chicken|fried chicken night|닭|닭다리 쟁탈전
duck|rubber duck|오리|고무 오리
goose|goose bumps|거위|황금 알 낳는 거위
sheep|counting sheep|양|양 세기
goat|goat on a mountain|염소|산 위의 염소
rabbit|rabbit in a hat|토끼|모자 속 토끼
mouse|computer mouse|쥐|독 안에 든 쥐
rat|lab rat|들쥐|하수구 들쥐
bear|teddy bear|곰|곰 인형
lion|lion's den|사자|사자 굴
tiger|paper tiger|호랑이|종이 호랑이
elephant|elephant in the room|코끼리|코끼리 코 돌기
monkey|monkey see, monkey do|원숭이|원숭이 엉덩이
gorilla|gorilla chest thump|고릴라|가슴 치는 고릴라
giraffe|giraffe with a sore neck|기린|목이 아픈 기린
zebra|zebra crossing|얼룩말|얼룩말 줄무늬
kangaroo|kangaroo pouch|캥거루|캥거루 주머니
koala|koala hug|코알라|잠자는 코알라
panda|panda eyes|판다|판다 눈
wolf|lone wolf|늑대|외로운 늑대
fox|sly old fox|여우|꾀 많은 여우
deer|deer in the headlights|사슴|사슴 같은 눈
camel|camel hump|낙타|낙타 혹
hippo|hungry hippo|하마|물 먹는 하마
rhino|rhino horn|코뿔소|코뿔소 뿔
crocodile|crocodile tears|악어|악어의 눈물
snake|snake in the grass|뱀|풀숲의 뱀
frog|frog in my throat|개구리|우물 안 개구리
turtle|turtle shell|거북이|거북이 달리기
snail|snail mail|달팽이|달팽이 집
spider|spider web|거미|거미줄
ant|ants in your pants|개미|개미 허리
bee|busy bee|벌|부지런한 꿀벌
butterfly|butterfly in my tummy|나비|나비 효과
mosquito|mosquito bite|모기|모기 물린 자국
worm|early worm|지렁이|비 온 뒤 지렁이
bat|vampire bat|박쥐|흡혈 박쥐
owl|night owl|부엉이|밤의 부엉이
eagle|bald eagle|독수리|대머리 독수리
parrot|pirate's parrot|앵무새|해적의 앵무새
penguin|penguin walk|펭귄|펭귄 걸음
peacock|proud as a peacock|공작|공작 꼬리
flamingo|pink flamingo|플라밍고|분홍 플라밍고
swan|swan lake|백조|백조의 호수
shark|shark attack|상어|상어 가족
whale|blue whale|고래|고래 싸움
dolphin|dolphin show|돌고래|돌고래 쇼
octopus|octopus arms|문어|문어 다리
squid|squid ink|오징어|오징어 먹물
crab|crab walk|게|게 옆걸음
jellyfish|jellyfish sting|해파리|해파리에 쏘임
starfish|starfish on the sand|불가사리|모래 위 불가사리
dinosaur|dinosaur bones|공룡|공룡 뼈
dragon|dragon breath|용|용 꿈
unicorn|unicorn horn|유니콘|유니콘 뿔
hamster|hamster wheel|햄스터|햄스터 쳇바퀴
squirrel|squirrel hiding nuts|다람쥐|도토리 숨기는 다람쥐
`);

pack('food', '🍕 Food', '🍕 음식', `
pizza|pizza delivery|피자|피자 배달
burger|cheese burger|햄버거|치즈 햄버거
bread|bread and butter|빵|갓 구운 빵
rice|bowl of rice|밥|밥 한 그릇
noodle|instant noodles|국수|잔치 국수
egg|scrambled eggs|계란|계란 말이
cheese|say cheese|치즈|늘어나는 치즈
milk|spilled milk|우유|엎지른 우유
butter|peanut butter|버터|땅콩 버터
honey|honey moon|꿀|꿀 떨어지는 눈
cake|birthday cake|케이크|생일 케이크
pie|apple pie|파이|사과 파이
cookie|cookie jar|쿠키|쿠키 상자
donut|donut hole|도넛|도넛 구멍
candy|cotton candy|사탕|솜사탕
chocolate|hot chocolate|초콜릿|따뜻한 초콜릿
ice cream|ice cream truck|아이스크림|아이스크림 트럭
popcorn|movie popcorn|팝콘|영화관 팝콘
pancake|stack of pancakes|팬케이크|팬케이크 탑
waffle|waffle iron|와플|와플 기계
sandwich|club sandwich|샌드위치|햄 샌드위치
salad|fruit salad|샐러드|과일 샐러드
soup|chicken soup|수프|뜨거운 국물
steak|juicy steak|스테이크|두꺼운 스테이크
bacon|bacon and eggs|베이컨|바삭한 베이컨
sausage|sausage on a stick|소시지|꼬치 소시지
taco|taco night|타코|매운 타코
sushi|sushi roll|초밥|회전 초밥
dumpling|steamed dumpling|만두|찐 만두
apple|apple of my eye|사과|사과 껍질
banana|banana peel|바나나|바나나 껍질
grape|bunch of grapes|포도|포도 한 송이
orange|orange juice|오렌지|오렌지 주스
lemon|lemon squeeze|레몬|레몬의 신맛
peach|peach fuzz|복숭아|복숭아 털
pear|pear tree|배|배나무
cherry|cherry on top|체리|케이크 위 체리
melon|water melon seeds|수박|수박씨 뱉기
strawberry|strawberry jam|딸기|딸기 잼
pineapple|pineapple on pizza|파인애플|피자 위 파인애플
coconut|coconut tree|코코넛|코코넛 나무
potato|couch potato|감자|감자 튀김
tomato|tomato sauce|토마토|토마토 소스
carrot|carrot and stick|당근|당근과 채찍
onion|onion tears|양파|양파 까다 눈물
garlic|garlic breath|마늘|마늘 냄새
pepper|red hot chili pepper|고추|청양 고추
corn|corn on the cob|옥수수|옥수수 수염
pumpkin|pumpkin lantern|호박|호박 마차
mushroom|magic mushroom house|버섯|버섯 집
broccoli|eat your broccoli|브로콜리|브로콜리 먹기 싫어
bean|jelly bean|콩|콩 한 쪽
nut|tough nut to crack|땅콩|땅콩 까기
salt|salt and pepper|소금|소금과 후추
sugar|sugar rush|설탕|설탕 폭탄
ketchup|ketchup bottle|케첩|케첩 짜기
coffee|coffee break|커피|커피 한 잔
tea|tea party|차|차 마시는 시간
juice|juice box|주스|주스 팩
soda|soda pop|탄산음료|탄산 트림
water|bottle of water|물|생수 한 병
`);

pack('home', '🛋️ At home', '🛋️ 집', `
bed|bed time story|침대|이층 침대
pillow|pillow fight|베개|베개 싸움
blanket|wet blanket|이불|이불 킥
chair|rocking chair|의자|흔들 의자
table|table manners|식탁|식탁 예절
sofa|sofa nap|소파|소파에서 낮잠
lamp|magic lamp|램프|요술 램프
light|light switch|전등|전등 스위치
door|knock on the door|문|문 두드리기
window|window shopping|창문|창문 닦기
floor|floor is lava|바닥|바닥은 용암
wall|wall paper|벽|벽지 바르기
roof|roof top party|지붕|지붕 위 고양이
stairs|up the stairs|계단|계단 오르기
key|car key|열쇠|잃어버린 열쇠
lock|lock and key|자물쇠|자전거 자물쇠
clock|alarm clock|시계|알람 시계
mirror|mirror on the wall|거울|거울아 거울아
phone|phone charger|전화|전화 충전기
remote|lost remote|리모컨|사라진 리모컨
television|flat screen television|텔레비전|텔레비전 보기
computer|computer game|컴퓨터|컴퓨터 게임
fan|ceiling fan|선풍기|선풍기 바람
fridge|fridge magnet|냉장고|냉장고 자석
oven|microwave oven|오븐|전자레인지 오븐
stove|hot stove|가스레인지|가스레인지 불
pan|frying pan|프라이팬|뜨거운 프라이팬
pot|pot of gold|냄비|라면 냄비
cup|paper cup|컵|종이컵
plate|full plate|접시|접시 깨기
bowl|fish bowl|그릇|밥 그릇
spoon|wooden spoon|숟가락|나무 숟가락
fork|fork in the road|포크|포크 질
knife|butter knife|칼|칼 갈기
chopsticks|pair of chopsticks|젓가락|젓가락 질
soap|soap bubble|비누|비누 거품
towel|beach towel|수건|수건 돌리기
toothbrush|electric toothbrush|칫솔|전동 칫솔
toilet|toilet paper|변기|화장실 휴지
bath|bubble bath|목욕|거품 목욕
shower|cold shower|샤워|찬물 샤워
sink|kitchen sink|싱크대|부엌 싱크대
broom|witch's broom|빗자루|마녀 빗자루
mop|mop the floor|걸레|걸레 질
vacuum|vacuum cleaner|청소기|로봇 청소기
laundry|pile of laundry|빨래|산더미 빨래
sock|missing sock|양말|짝 잃은 양말
shoe|shoe lace|신발|신발 끈
slipper|glass slipper|슬리퍼|화장실 슬리퍼
hat|party hat|모자|고깔 모자
shirt|t shirt|셔츠|셔츠 단추
pants|fancy pants|바지|바지 지퍼
dress|wedding dress|드레스|웨딩 드레스
coat|rain coat|코트|겨울 코트
glove|oven glove|장갑|주방 장갑
scarf|wool scarf|목도리|털 목도리
glasses|reading glasses|안경|돋보기 안경
umbrella|beach umbrella|우산|뒤집힌 우산
bag|sleeping bag|가방|책가방
wallet|empty wallet|지갑|텅 빈 지갑
`);

pack('places', '🗺️ Places', '🗺️ 장소', `
beach|beach ball|해변|해변 모래성
park|car park|공원|공원 벤치
school|school bus|학교|학교 종
class|class clown|교실|교실 청소
library|library book|도서관|도서관에서 쉿
store|toy store|가게|장난감 가게
market|super market|시장|시장 골목
mall|shopping mall|백화점|백화점 세일
bank|bank robber|은행|은행 강도
post office|post office line|우체국|우체국 택배
hospital|hospital bed|병원|병원 침대
dentist|dentist chair|치과|치과 의자
church|church bell|교회|교회 종
castle|bouncy castle|성|모래성
palace|royal palace|궁전|왕의 궁전
farm|farm house|농장|주말 농장
barn|barn door|헛간|소 헛간
zoo|petting zoo|동물원|동물원 사파리
circus|circus tent|서커스|서커스 천막
museum|wax museum|박물관|박물관 견학
theater|movie theater|극장|영화 극장
gym|jungle gym|헬스장|헬스장 등록
pool|swimming pool|수영장|수영장 미끄럼틀
playground|playground slide|놀이터|놀이터 그네
restaurant|fast food restaurant|식당|뷔페 식당
bakery|corner bakery|빵집|동네 빵집
cafe|cat cafe|카페|고양이 카페
hotel|five star hotel|호텔|오성급 호텔
airport|airport security|공항|공항 검색대
station|train station|역|기차역
subway|crowded subway|지하철|만원 지하철
bridge|london bridge|다리|무지개 다리
tunnel|light at the end of the tunnel|터널|터널 끝 빛
road|road trip|길|자동차 여행길
street|street food|거리|길거리 음식
city|big city lights|도시|도시의 불빛
town|ghost town|마을|유령 마을
island|desert island|섬|무인도
desert|hot desert sun|사막|사막 오아시스
jungle|jungle book|정글|정글 탐험
forest|deep dark forest|숲|깊고 어두운 숲
mountain|mountain climber|산|산 정상
cave|bat cave|동굴|박쥐 동굴
river|down the river|강|강 건너기
lake|frozen lake|호수|얼어붙은 호수
ocean|drop in the ocean|바다|넓은 바다
volcano|volcano eruption|화산|화산 폭발
moon|walk on the moon|달|달 착륙
mars|life on mars|화성|화성인
space|outer space|우주|우주 여행
north pole|trip to the north pole|북극|북극곰
egypt|egypt pyramid|이집트|이집트 피라미드
paris|tower in paris|파리|파리 에펠탑
new york|new york taxi|뉴욕|뉴욕 노란 택시
china|great wall of china|중국|만리장성
japan|trip to japan|일본|일본 온천
hawaii|hawaii shirt|하와이|하와이 춤
kitchen|soup kitchen|부엌|할머니 부엌
garden|secret garden|정원|비밀 정원
elevator|elevator music|엘리베이터|엘리베이터 버튼
`);

pack('nature', '🌦️ Nature', '🌦️ 자연', `
sun|sun glasses|해|해돋이
star|shooting star|별|별똥별
cloud|cloud nine|구름|뭉게구름
rain|rain drop|비|빗방울
snow|snow ball fight|눈|눈싸움
ice|break the ice|얼음|얼음 땡
wind|wind mill|바람|바람개비
storm|storm in a tea cup|폭풍|폭풍 전 고요
thunder|thunder and lightning|천둥|천둥 번개
lightning|lightning speed|번개|번개 모임
rainbow|over the rainbow|무지개|일곱 색 무지개
fog|thick fog|안개|짙은 안개
fire|camp fire|불|모닥불
smoke|smoke alarm|연기|연기 경보기
tree|family tree|나무|크리스마스 나무
leaf|turn over a new leaf|잎|떨어지는 잎
flower|flower pot|꽃|꽃 화분
rose|bed of roses|장미|장미 가시
grass|cut the grass|풀|잔디 깎기
seed|plant a seed|씨앗|씨앗 심기
root|tree root|뿌리|나무 뿌리
branch|olive branch|나뭇가지|부러진 나뭇가지
wood|drift wood|장작|장작 패기
rock|rock and roll|바위|흔들 바위
stone|stepping stone|돌|징검다리 돌
sand|sand castle|모래|모래 찜질
mud|mud pie|진흙|진흙 놀이
dirt|dirt bike|흙|흙장난
gold|gold medal|금|금메달
silver|silver spoon|은|은수저
diamond|diamond ring|다이아|다이아 반지
wave|heat wave|파도|파도 타기
shell|sea shell|조개|조개 껍데기
pond|duck pond|연못|오리 연못
waterfall|chase a waterfall|폭포|폭포 수
hill|roll down the hill|언덕|언덕 구르기
spring|spring cleaning|봄|봄 대청소
summer|summer camp|여름|여름 방학
autumn|autumn leaves|가을|가을 단풍
winter|winter sleep|겨울|겨울 잠
night|night light|밤|밤하늘
morning|good morning kiss|아침|상쾌한 아침
shadow|shadow puppet|그림자|그림자 놀이
air|fresh air|공기|맑은 공기
earthquake|big earthquake drill|지진|지진 대피 훈련
`);

pack('people', '🧑‍🚒 People', '🧑‍🚒 사람', `
baby|baby sitter|아기|아기 울음
mom|soccer mom|엄마|엄마 잔소리
dad|dad joke|아빠|아재 개그
grandma|grandma's house|할머니|할머니 손맛
grandpa|grandpa's snoring|할아버지|할아버지 틀니
sister|big sister|언니|우리 큰 언니
brother|little brother|남동생|말썽꾸러기 남동생
twin|evil twin|쌍둥이|똑 닮은 쌍둥이
friend|best friend|친구|단짝 친구
neighbor|noisy neighbor|이웃|시끄러운 이웃
king|king size bed|왕|왕의 자리
queen|drama queen|여왕|드라마 여왕
prince|frog prince|왕자|개구리 왕자
princess|sleeping princess|공주|잠자는 공주
knight|knight in shining armor|기사|백마 탄 기사
pirate|pirate ship|해적|해적선
ninja|ninja star|닌자|닌자 표창
cowboy|cowboy boots|카우보이|카우보이 모자
clown|clown nose|광대|광대 코
wizard|wizard wand|마법사|마법사 지팡이
witch|witch hunt|마녀|마녀 사냥
ghost|ghost story|귀신|귀신 이야기
zombie|zombie walk|좀비|좀비 떼
vampire|vampire teeth|뱀파이어|뱀파이어 송곳니
mummy|mummy wrap|미라|붕대 감은 미라
alien|alien space ship|외계인|외계인 우주선
robot|robot dance|로봇|로봇 춤
superhero|superhero cape|영웅|영웅 망토
doctor|doctor's note|의사|의사 진단서
nurse|school nurse|간호사|보건실 간호사
teacher|teacher's pet|선생님|선생님 애제자
chef|chef's hat|요리사|요리사 모자
farmer|farmer's market|농부|농부의 땀
police|police car|경찰|경찰차
firefighter|brave firefighter|소방관|용감한 소방관
pilot|test pilot|조종사|비행기 조종사
sailor|sailor suit|선원|선원 옷
soldier|toy soldier|군인|군인 아저씨
spy|secret spy|스파이|비밀 스파이
thief|car thief|도둑|밤 도둑
judge|judge's hammer|판사|판사의 망치
lawyer|call my lawyer|변호사|변호사 선임
artist|street artist|화가|거리의 화가
singer|opera singer|가수|오페라 가수
dancer|belly dancer|댄서|춤추는 댄서
actor|movie actor|배우|영화 배우
magician|magician's trick|마술사|마술사 속임수
barber|barber shop|이발사|동네 이발소
plumber|call the plumber|배관공|막힌 변기 배관공
mailman|mailman and dog|우체부|우체부 아저씨
boss|boss battle|사장|사장님 눈치
coach|life coach|코치|호랑이 코치
caveman|caveman club|원시인|원시인 몽둥이
santa|santa's sleigh|산타|산타 썰매
`);

pack('play', '⚽ Play & sport', '⚽ 놀이와 운동', `
ball|crystal ball|공|공 던지기
game|board game|게임|보드 게임
card|credit card|카드|카드 섞기
dice|roll the dice|주사위|주사위 던지기
puzzle|jigsaw puzzle|퍼즐|퍼즐 조각
toy|wind up toy|장난감|태엽 장난감
doll|doll house|인형|인형의 집
kite|fly a kite|연|연 날리기
balloon|hot air balloon|풍선|열기구 풍선
swing|swing set|그네|그네 타기
slide|water slide|미끄럼틀|물 미끄럼틀
soccer|soccer goal|축구|축구 골대
baseball|baseball cap|야구|야구 모자
basketball|basketball hoop|농구|농구 골대
tennis|table tennis|테니스|테니스 채
golf|mini golf|골프|미니 골프
bowling|bowling pin|볼링|볼링 핀
boxing|boxing glove|권투|권투 장갑
karate|karate chop|태권도|태권도 검은 띠
swim|swim suit|수영|수영복
surf|surf board|서핑|서핑 보드
ski|ski jump|스키|스키 점프
skate|ice skate|스케이트|얼음 스케이트
bike|mountain bike|자전거|자전거 헬멧
race|egg and spoon race|달리기|이어 달리기
jump|jump rope|줄넘기|줄넘기 이단 뛰기
tag|freeze tag|술래|술래 잡기
hide|hide and seek|숨바꼭질|숨바꼭질 술래
camp|camp out|캠핑|캠핑 텐트
fishing|fishing rod|낚시|낚싯대
dance|break dance|춤|막춤 대회
song|theme song|노래|주제가
drum|drum roll|북|북 치기
guitar|air guitar|기타|기타 연주
piano|piano lesson|피아노|피아노 학원
violin|tiny violin|바이올린|바이올린 활
trumpet|blow your own trumpet|나팔|나팔 불기
whistle|whistle blow|호루라기|호루라기 소리
movie|scary movie|영화|무서운 영화
book|comic book|책|만화책
photo|family photo|사진|가족 사진
party|surprise party|파티|깜짝 파티
prize|first prize|상|일등 상
trophy|shiny trophy|트로피|우승 트로피
team|dream team|팀|환상의 팀
magic|magic trick|마술|카드 마술
paint|wet paint|물감|물감 놀이
draw|draw the line|그림|그림 그리기
glue|super glue|풀칠|딱풀 풀칠
scissors|rock paper scissors|가위|가위 바위 보
`);

pack('things', '🧰 Things', '🧰 물건', `
car|race car|자동차|경주용 자동차
bus|double deck bus|버스|이층 버스
train|train track|기차|기차 선로
plane|paper plane|비행기|종이 비행기
boat|row boat|배 타기|노 젓는 배
ship|space ship|선박|침몰한 선박
rocket|rocket science|로켓|로켓 발사
truck|fire truck|트럭|소방 트럭
taxi|taxi driver|택시|택시 기사
wheel|ferris wheel|바퀴|대관람차 바퀴
tire|flat tire|타이어|펑크 난 타이어
helicopter|rescue helicopter|헬리콥터|구조 헬리콥터
anchor|drop the anchor|닻|닻 내리기
map|treasure map|지도|보물 지도
box|lunch box|상자|도시락 상자
bottle|message in a bottle|병|병 속 편지
can|trash can|깡통|깡통 차기
trash|take out the trash|쓰레기|쓰레기 버리기
money|pocket money|돈|용돈
coin|flip a coin|동전|동전 던지기
ring|boxing ring|반지|결혼 반지
crown|golden crown|왕관|황금 왕관
sword|sword fight|검|검 싸움
shield|shield and spear|방패|창과 방패
arrow|bow and arrow|화살|큐피드 화살
bomb|time bomb|폭탄|시한 폭탄
rope|tug of war rope|밧줄|밧줄 당기기
net|fish net|그물|고기 잡는 그물
ladder|ladder truck|사다리|사다리 타기
hammer|hammer and nail|망치|망치와 못
nail|nail polish|못|못 박기
saw|chain saw|톱|전기 톱
shovel|snow shovel|삽|눈 치우는 삽
needle|needle in a haystack|바늘|바늘 도둑
thread|needle and thread|실|바늘과 실
button|push my button|단추|떨어진 단추
zipper|stuck zipper|지퍼|고장 난 지퍼
candle|birthday candle|양초|생일 초
match|match stick|성냥|성냥팔이 소녀
battery|dead battery|건전지|방전된 건전지
camera|hidden camera|카메라|몰래 카메라
microphone|drop the microphone|마이크|마이크 테스트
letter|love letter|편지|연애 편지
stamp|stamp collection|우표|우표 수집
pencil|pencil case|연필|연필 깎기
paper|news paper|종이|종이 접기
flag|white flag|깃발|하얀 깃발
tent|circus tent pole|텐트|텐트 치기
telescope|space telescope|망원경|별 보는 망원경
magnet|chick magnet|자석|자석 낚시
bell|door bell|종|초인종
horn|car horn|경적|자동차 경적
mask|face mask|가면|복면 가면
wig|clown wig|가발|벗겨진 가발
gift|gift wrap|선물|선물 포장
ticket|golden ticket|표|매진된 표
password|forgot my password|비밀번호|까먹은 비밀번호
`);

pack('actions', '🤸 Life & actions', '🤸 일상과 행동', `
sleep|sleep walk|잠|잠꼬대
dream|day dream|꿈|돼지 꿈
snore|loud snore|코골이|천둥 코골이
yawn|big yawn|하품|전염되는 하품
sneeze|sneeze attack|재채기|연속 재채기
cough|cough drop|기침|기침 사탕
hiccup|case of the hiccups|딸꾹질|멈추지 않는 딸꾹질
burp|baby burp|트림|아기 트림
fart|silent fart|방귀|소리 없는 방귀
laugh|last laugh|웃음|웃음 참기
cry|cry baby|울음|울보 눈물
smile|fake smile|미소|억지 미소
kiss|blow a kiss|뽀뽀|손 뽀뽀
hug|group hug|포옹|단체 포옹
wink|wink of an eye|윙크|어설픈 윙크
clap|slow clap|박수|물개 박수
good bye|wave good bye|인사|작별 인사
shake|shake it off|흔들기|엉덩이 흔들기
bite|one last bite|한 입|한 입만
chew|chew gum|껌|풍선 껌
cook|cook book|요리|요리 대회
bake|bake sale|굽기|빵 굽는 냄새
wash|car wash|씻기|손 씻기
shave|close shave|면도|아빠 면도
haircut|bad haircut|머리 자르기|망한 앞머리
shopping|shopping cart|쇼핑|쇼핑 카트
diet|start a diet|다이어트|다이어트 내일부터
homework|homework excuse|숙제|밀린 숙제
test|pop quiz test|시험|시험 벼락치기
job|dream job|직장|꿈의 직장
work|team work|일|월요일 출근
vacation|family vacation|휴가|가족 휴가
wedding|wedding cake|결혼식|결혼식 부케
birthday|happy birthday song|생일|생일 축하 노래
holiday|bank holiday|명절|명절 잔소리
christmas|christmas stocking|크리스마스|크리스마스 양말
halloween|halloween costume|할로윈|할로윈 분장
new year|new year's wish|새해|새해 결심
traffic|traffic jam|교통|교통 체증
accident|happy accident|사고|접촉 사고
secret|top secret|비밀|일급 비밀
lie|white lie|거짓말|하얀 거짓말
joke|knock knock joke|농담|썰렁한 농담
fight|food fight|싸움|음식 싸움
hunger|hunger pains|배고픔|꼬르륵 배꼽시계
cold|catch a cold|감기|감기 몸살
fever|fever dream|열|펄펄 끓는 열
medicine|taste of medicine|약|쓴 약
shot|flu shot|주사|독감 주사
tooth|sweet tooth|이|흔들리는 이
hair|bad hair day|머리카락|새 머리카락 뽑기
nose|runny nose|코|콧물 줄줄
ear|ear wax|귀|귀 파기
eye|black eye|눈알|눈병 난 눈알
foot|foot print|발|발 냄새
hand|hand shake|손|손 글씨
finger|finger food|손가락|손가락 약속
belly|belly button|배꼽|배꼽 빠지게
brain|brain freeze|뇌|뇌가 정지
heart|broken heart|심장|깨진 하트
`);

pack('korea', '🇰🇷 K-fun', '🇰🇷 한국', `
kimchi|kimchi fridge|김치|김치 냉장고
seaweed roll|seaweed roll picnic|김밥|소풍 김밥
spicy rice cake|spicy rice cake stand|떡볶이|떡볶이 포장마차
ramen|late night ramen|라면|야식 라면
barbecue|korean barbecue grill|고기구이|삼겹살 불판
soybean stew|stinky soybean stew|된장|보글보글 된장찌개
mixed rice|stone pot mixed rice|비빔밥|돌솥 비빔밥
black bean noodles|black bean noodle delivery|짜장면|짜장면 배달
shaved ice|red bean shaved ice|빙수|팥빙수
fish bun|winter fish bun|붕어빵|겨울 붕어빵
rice cake|rice cake soup|떡|새해 떡국
hanbok|wear a hanbok|한복|한복 입고 절하기
taekwondo|taekwondo kick|발차기|태권도 발차기
karaoke|karaoke room|노래방|노래방 점수
public bath|public bath scrub|목욕탕|목욕탕 때밀이
sauna|sauna towel hat|찜질방|찜질방 양머리
k-pop|k-pop idol|아이돌|아이돌 칼군무
k-drama|k-drama kiss|드라마|막장 드라마
heated floor|nap on a heated floor|온돌|뜨끈한 온돌방
convenience store|convenience store snack|편의점|편의점 삼각김밥
delivery|super fast delivery|배달|총알 배달
exam day|big exam day|수능|수능 대박
harvest moon|harvest moon feast|추석|추석 송편
bow|new year bow money|세배|세뱃돈
seoul|seoul tower|서울|서울 남산 타워
jeju|jeju orange|제주도|제주도 감귤
han river|chicken by the han river|한강|한강 치맥
school uniform|too small school uniform|교복|작아진 교복
side dish|free side dish refill|반찬|반찬 더 주세요
chopstick spoon|spoon and chopsticks set|수저|수저 놓기
spinning top|whip a spinning top|팽이|팽이 치기
hopscotch|hopscotch on the street|땅따먹기|땅따먹기 금 밟기
red light green light|red light green light game|술래 인형|무궁화 꽃이 피었습니다
dalgona|dalgona candy shape|달고나|달고나 뽑기
hiking|old man hiking gear|등산|등산복 패션
selfie|finger heart selfie|셀카|손가락 하트 셀카
bet|best of three bet|내기|삼세판 내기
military|off to the military|군대|군대 가는 날
nunchi|quick sense of nunchi|눈치|눈치 게임
mother in law|mother in law visit|시어머니|시어머니 방문
`);
  return PACKS;
})();
