/* The Coyote Chaos cards. Edit the words here; keep the ORDER, because it matches the picture sheets.
   Action row: id | colour | emoji | SAY (English) | DO (English) | SAY (Korean) | DO (Korean) */
(function () {
  const rows = text => text.trim().split('\n').map(l => l.split('|'));
  const action = pack => ([id, colour, icon, say, act, saykr, actkr], cell) => ({ id, type: 'action', pack, cell, colour, icon, name: [say, saykr], how: [act, actkr] });

  const PARTY = rows(`
chicken|orange|🐔|BAWK!|Flap your elbows like a chicken.|꼬끼오!|팔꿈치를 닭 날개처럼 파닥파닥.
yeehaw|pink|🤠|YEEHAW!|Swing a lasso over your head.|이랴!|머리 위로 올가미를 빙빙 돌려요.
chomp|green|🐊|CHOMP!|Snap your arms shut like a crocodile.|냠!|두 팔로 악어 입처럼 탁 물어요.
sneeze|blue|🤧|AH-CHOO!|A giant sneeze into your elbow.|에취!|팔꿈치에 대고 엄청난 재채기.
disco|purple|🕺|DISCO!|Point to the sky, then across to the floor.|디스코!|하늘을 찌르고 바닥을 찔러요.
monkey|orange|🐒|OOH OOH!|Scratch your armpits.|우끼끼!|겨드랑이를 긁어요.
shock|blue|😱|GASP!|Both hands on your cheeks, mouth wide open.|헉!|두 손을 볼에 대고 입을 크게.
flex|pink|💪|BOOM!|Flex both muscles.|불끈!|양팔 알통 자랑.
fish|green|🐟|BLUB BLUB|Fish lips and little fins by your ears.|뻐끔뻐끔|물고기 입술, 귀 옆에 지느러미.
airplane|blue|✈️|NEOOOW!|Arms out and lean like a plane.|슈웅!|팔을 벌리고 비행기처럼 기울여요.
penguin|purple|🐧|WADDLE|Arms stuck to your sides, hands flapping, wobble.|뒤뚱뒤뚱|팔은 옆에 붙이고 손만 파닥, 흔들흔들.
spaghetti|orange|🍝|SLURP!|Suck up one very long noodle.|후루룩!|아주 긴 국수를 빨아들여요.
gorilla|green|🦍|OOGA!|Beat your chest.|우가!|가슴을 두드려요.
phone|pink|📞|HELLOOO?|Hold a banana phone to your ear.|여보세요?|바나나 전화를 귀에 대요.
elephant|purple|🐘|PAWOO!|One arm is your trunk. Lift it high.|뿌우!|한 팔을 코끼리 코처럼 번쩍.
cry|yellow|😭|WAAAH!|Rub your eyes like a baby.|으앙!|아기처럼 눈을 비벼요.`).map(action('party'));

  const GENZ = rows(`
dab|blue|🙅|DAB!|Hide your face in one elbow, other arm out.|댑!|한 팔꿈치에 얼굴을 묻고 다른 팔은 쭉.
sixseven|orange|⚖️|SIX SEVEN!|Palms up, weigh them up and down.|식스 세븐!|손바닥을 위로, 번갈아 들썩.
slay|pink|💅|SLAY!|Flip your hair and show your nails.|슬레이!|머리를 넘기고 손톱 자랑.
rizz|purple|😏|RIZZ!|One eyebrow up, finger guns.|리즈!|눈썹 하나 올리고 손가락 총.
bruh|yellow|🤦|BRUH.|Slow face palm.|아 진짜.|천천히 이마를 탁.
sus|green|🕵️|SUS!|Squint and point at someone.|수상해!|눈을 가늘게 뜨고 누군가를 가리켜요.
yeet|orange|🚀|YEET!|Throw something invisible very far.|야잇!|보이지 않는 걸 아주 멀리 던져요.
selfie|blue|🤳|CHEESE!|Duck face selfie.|찰칵!|오리 입술 셀카.
mewing|purple|🤫|SHH…|Finger to lips, then trace your jaw.|쉿…|입술에 손가락, 턱선을 따라 쓱.
aura|green|✨|+1000 AURA!|Hands glow and rise from your sides.|아우라 천 점!|두 손을 빛내며 위로.
npc|yellow|🤖|HAVE A NICE DAY|Stiff robot wave, blank face.|좋은 하루 되세요|무표정으로 로봇처럼 손 흔들기.
floss|pink|🪥|FLOSS!|Swing straight arms past your hips.|플로스!|팔을 쭉 펴고 엉덩이 앞뒤로.
micdrop|orange|🎤|MIC DROP!|Hold out a microphone and drop it.|끝!|마이크를 내밀고 툭 떨어뜨려요.
nocap|blue|🧢|NO CAP!|Take off an invisible cap.|진짜야!|보이지 않는 모자를 벗어요.
main|purple|🌟|MAIN CHARACTER!|Gaze far away, wind in your hair.|내가 주인공!|바람 맞으며 먼 곳을 바라봐요.
heartbreak|pink|💔|EMOTIONAL DAMAGE!|Clutch your heart and reel back.|내 마음!|가슴을 부여잡고 휘청.`).map((r, i) => action('genz')(r, i));

  const KFUN = rows(`
heart|pink|🫰|SARANGHAE!|Tiny finger heart.|사랑해!|손가락 하트.
bigheart|orange|🫶|LOVE YOU!|Huge heart over your head.|하트 뿅!|머리 위로 큰 하트.
aegyo|yellow|🥺|BBUING BBUING|Fists on your cheeks, twist them cutely.|뿌잉뿌잉|주먹을 볼에 대고 애교.
daebak|blue|🤩|DAEBAK!|Two thumbs way up.|대박!|엄지 두 개 척!
fighting|green|✊|FIGHTING!|Pump your fist.|파이팅!|주먹을 불끈.
kimchi|orange|🌶️|SO SPICY!|Fan your open mouth.|아 매워!|벌린 입에 손부채질.
ninja|purple|🥷|HI-YAH!|Karate chop.|얍!|태권도 손날 치기.
zombie|green|🧟|BRAAAINS|Arms out, head tilted, groan.|으어어|팔 뻗고 고개를 꺾고 으어어.
oldie|yellow|👵|AIGOO!|Hold your sore back.|아이고!|아픈 허리를 잡아요.
sleepy|blue|😴|ZZZ…|Rest your head on your hands and snore.|드르렁…|두 손에 머리를 대고 코골기.
kiss|pink|😘|MWAH!|Blow a big kiss.|쪽!|손키스 날리기.
dino|green|🦖|RAWR!|Claws up and roar.|크앙!|발톱을 세우고 포효.
superhero|blue|🦸|TO THE RESCUE!|One fist to the sky.|출동!|한 주먹을 하늘로.
toilet|orange|🚽|UH OH!|Squeeze your knees together and wiggle.|급해!|무릎을 모으고 꼼지락.
stinky|purple|🦨|PEE-YEW!|Pinch your nose and wave the smell away.|어우 냄새!|코를 막고 냄새를 쫓아요.
sumo|yellow|🤼|DOSUKOI!|Slap your knees and lean in.|으랏차!|무릎을 탁 치고 몸을 숙여요.`).map(action('kfun'));

  /* Coyote cards change the rules. target: 'colour' hits every card of one colour, 'card' sits on one card, 'all' changes the whole line. */
  const COYOTE = rows(`
whisper|colour|🤫|WHISPER|Whisper every {c} card.|속삭여!|{c} 카드는 모두 속삭여요.
shout|colour|📣|SHOUT|Shout every {c} card.|외쳐!|{c} 카드는 모두 크게 외쳐요.
double|colour|✌️|DOUBLE TROUBLE|Do every {c} card twice.|두 번!|{c} 카드는 모두 두 번 해요.
mime|colour|🤐|ZIP IT|{c} cards: do the move, say nothing.|입 꾹!|{c} 카드는 말없이 동작만.
words|colour|🗿|STATUE|{c} cards: say the word, do not move.|동상!|{c} 카드는 움직이지 말고 말만.
everyone|card|👨‍👩‍👧‍👦|EVERYBODY!|Every player does this card together.|다 같이!|이 카드는 모두 함께 해요.
spin|card|🌀|SPIN IT|Turn all the way around, then do this card.|빙글!|한 바퀴 돈 다음 이 카드를 해요.
reverse|all|🔄|REVERSE|The line now goes from the last card to the first.|거꾸로!|이제 마지막 카드부터 거꾸로 해요.`).map(([id, target, icon, en, enHow, ko, koHow], cell) => ({ id, type: 'coyote', target, cell, icon, name: [en, ko], how: [enHow, koHow] }));

  /* Attack cards stick to one player (all their turns) or one card (everyone who does it). */
  const ATTACK = rows(`
trex|🦖|T-REX ARMS|Elbows glued to your sides.|티라노 팔|팔꿈치를 옆구리에 딱 붙여요.
opera|🎭|OPERA STAR|Sing it like an opera singer.|오페라 가수|오페라처럼 노래해요.
baby|🍼|BIG BABY|Use a baby voice.|아기 목소리|아기 목소리로 말해요.
robot|🦾|ROBOT MODE|Talk and move like a robot.|로봇 모드|로봇처럼 말하고 움직여요.
tongue|😛|TONGUE OUT|Keep your tongue sticking out.|메롱|혀를 내민 채로 해요.
blind|🙈|NO PEEKING|Keep your eyes shut.|눈 감기|눈을 꼭 감고 해요.
stand|🦩|FLAMINGO|Stand on one leg.|홍학|한 발로 서서 해요.
grandpa|👴|GRANDPA|Use your shakiest grandpa voice.|할아버지|덜덜 떠는 할아버지 목소리로.`).map(([id, icon, en, enHow, ko, koHow], i) => ({ id, type: 'attack', cell: i + 8, icon, name: [en, ko], how: [enHow, koHow] }));

  const COLOURS = { orange: ['ORANGE', '주황', '#ff8a1f'], pink: ['PINK', '분홍', '#ff4f9a'], green: ['GREEN', '초록', '#1fae6b'], blue: ['BLUE', '파랑', '#2384e8'], purple: ['PURPLE', '보라', '#8b46d6'], yellow: ['YELLOW', '노랑', '#d79a00'] };
  window.CoyoteCards = { PARTY, GENZ, KFUN, COYOTE, ATTACK, COLOURS, ACTIONS: [...PARTY, ...GENZ, ...KFUN] };
})();
