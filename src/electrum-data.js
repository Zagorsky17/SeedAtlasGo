/*!
Electrum - lightweight Bitcoin client
Copyright (C) 2011 thomasv@gitorious
Copyright (C) 2014 Thomas Voegtlin

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation files
(the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of the Software,
and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS
BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// https://github.com/spesmilo/electrum/tree/4.8.4/electrum
// Only words shared by old_mnemonic.py and wordlist/english.txt can occur here.
export const legacyWords = new Set(`able about above abuse accident acid across act action add admit advice afraid again age agree
ahead aim air allow almost alone already also alter always among ancient anger angry animal
another answer any apart appear apple army around arrive arrow art ask attack aunt autumn avoid
awake away awkward baby bag balance ball bar barely battle beauty become before begin behind
believe bench best better between beyond bid bird birth bitter black blade blame blanket bless
blind blood blossom blue blur blush board boat body bomb bone book bottom bounce box brain
brand brave bread breeze bridge bright bring broken brother brown brush bubble build bullet
burden burst bus busy cage calm canvas card carry catch caught cause ceiling certain chair
change chase cheap check cheese chest child choice choose circle city claim claw clay clean
click climb clock close cloud clutch coffee collect color comfort common company connect
consider control cool core cost couch country couple course cousin cover crack crash crawl
crazy cream creek crime cross crowd cruel crumble crush cry crystal cup curtain curve cute dad
dance danger daughter dawn deal decide defense define demand deny depend depth describe desert
desk despair destroy diamond dinner dirt discover dish distance doctor dog doll door double
dove dragon drama draw dream dress drift drink drive drop drum dry duck dumb during dust eager
early earth easily easy echo edge effort egg either embrace emotion empty end endless enemy
energy engine enjoy enough enter entire erase escape essence eternal evil example excuse exist
expect explain express eye fade faint faith false family fan fantasy father fault favorite feed
few field figure final find finger finish fire first fish fix flag flame flash flat flight flip
float floor flower fly focus fog fold follow foot force forest forget forward fragile frame
fresh friend front frost frown frozen fruit funny future gain game garden gas gasp gather gaze
gentle ghost giant gift giggle girl give glad glance glare glass glide glory glove glow good
goose grab grace grant grass great green grief group grow guard guess guide guilt guitar gun
hair half hand happy harsh health heart heavy hello help hero hidden high hill history hollow
home honey hope horse hospital hour huge human hundred hungry hunt hurry hurt husband ice idea
ignore image inch inhale inner innocent insane inside interest into invite iron jealous jeans
job join joke journey joy judge juice jump just keep key kick kid kingdom kiss kitchen knee
knife knock know lady language large laugh law lazy leaf learn leave left leg lesson letter
level lift like limb limit liquid little lonely long loud love lucky lunch machine magic make
manage march mask mass master match math matter mean measure melody melt memory mention mercy
message metal middle midnight milk million mind minute mirror misery mistake mix mom moment
monkey monster month moon moral more morning mother motion mountain movie much muscle music
myself mystery name nation nature near neck need neither nerve never next nice night noise
normal north nose note nothing notice number object observe ocean off offer often okay once
only open opinion orange order other outside over own page pair palm paper parent park party
pass path patient pattern pause peace pen pencil people perfect person phone physical picture
piece pig pink place planet plastic plate play please poem poet point pool position possible
power practice praise prefer prepare present pretty price pride problem process protect proud
pull pulse punch purpose push put puzzle question quick quit rabbit radio raise random rare
rather raw ready real reason rebel recall receive reflect refuse regret relax release remain
remember remind remove repeat replace retreat return reveal rhythm rich ring ripple river road
rose rough royal rude rule run sad sadness safe sail salt satisfy save scale scatter scene
school screen sea search season second secret seek sense sentence settle seven shadow shield
shift shine ship shiver shock shoe shoot shoulder shove shy sick sign silent silly silver
simple since sister six size skill skin slam sleep slice slide slight small smart smile smoke
smooth snake snap snow social soft soldier someone song soon sorry sort soul sound space speak
special speed spell spend spider spin spirit split sport spot spread spring square squeeze
stage stand start state stay steel step stick still sting stock stomach stone story street
strike strong struggle student stuff stumble style subject such sudden suffer suit summer
sunset sure surface surprise surround swallow swear sweet swim swing sword table talent talk
task taste teach team tell test thank then there thing thought three throw thunder tide time
tiny tired today toe together tomorrow tongue tonight tool toss total toward tower town trade
train travel treat tree trick trip trouble truck true truly trust truth try tumble turn twenty
twice twist two type ugly unable uncle under universe unknown upon upset use useless valley
vast velvet very view visit voice void volume wait walk wall want warm warrior wash waste water
wave weapon weather weird welcome wet wheel whisper wife wild win window winter wise wish wolf
woman wonder wood work world worry worth wrap wrist write wrong yard yellow young youth`.split(/\s+/));

// CJK_INTERVALS from mnemonic.py, used to remove spaces between adjacent characters.
export const cjk = /[\u4e00-\u9fff\u3400-\u4dbf\u{20000}-\u{2a6df}\u{2a700}-\u{2b73f}\u{2b740}-\u{2b81f}\uf900-\ufaff\u{2f800}-\u{2fa1d}\u3190-\u319f\u2e80-\u2eff\u2f00-\u2fdf\u31c0-\u31ef\u2ff0-\u2fff\u{e0100}-\u{e01ef}\u3100-\u312f\u31a0-\u31bf\uff00-\uffef\u3040-\u309f\u30a0-\u30ff\u31f0-\u31ff\u{1b000}-\u{1b0ff}\uac00-\ud7af\u1100-\u11ff\ua960-\ua97f\ud7b0-\ud7ff\u3130-\u318f\ua4d0-\ua4ff\u{16f00}-\u{16f9f}\ua000-\ua48f\ua490-\ua4cf]/u;

// Python unicodedata.combining(c) != 0 (Unicode 17). Some marks have class zero and must stay.
export const combining = /[\u0300-\u034e\u0350-\u036f\u0483-\u0487\u0591-\u05bd\u05bf\u05c1-\u05c2\u05c4-\u05c5\u05c7\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed\u0711\u0730-\u074a\u07eb-\u07f3\u07fd\u0816-\u0819\u081b-\u0823\u0825-\u0827\u0829-\u082d\u0859-\u085b\u0897-\u089f\u08ca-\u08e1\u08e3-\u08ff\u093c\u094d\u0951-\u0954\u09bc\u09cd\u09fe\u0a3c\u0a4d\u0abc\u0acd\u0b3c\u0b4d\u0bcd\u0c3c\u0c4d\u0c55-\u0c56\u0cbc\u0ccd\u0d3b-\u0d3c\u0d4d\u0dca\u0e38-\u0e3a\u0e48-\u0e4b\u0eb8-\u0eba\u0ec8-\u0ecb\u0f18-\u0f19\u0f35\u0f37\u0f39\u0f71-\u0f72\u0f74\u0f7a-\u0f7d\u0f80\u0f82-\u0f84\u0f86-\u0f87\u0fc6\u1037\u1039-\u103a\u108d\u135d-\u135f\u1714-\u1715\u1734\u17d2\u17dd\u18a9\u1939-\u193b\u1a17-\u1a18\u1a60\u1a75-\u1a7c\u1a7f\u1ab0-\u1abd\u1abf-\u1add\u1ae0-\u1aeb\u1b34\u1b44\u1b6b-\u1b73\u1baa-\u1bab\u1be6\u1bf2-\u1bf3\u1c37\u1cd0-\u1cd2\u1cd4-\u1ce0\u1ce2-\u1ce8\u1ced\u1cf4\u1cf8-\u1cf9\u1dc0-\u1dff\u20d0-\u20dc\u20e1\u20e5-\u20f0\u2cef-\u2cf1\u2d7f\u2de0-\u2dff\u302a-\u302f\u3099-\u309a\ua66f\ua674-\ua67d\ua69e-\ua69f\ua6f0-\ua6f1\ua806\ua82c\ua8c4\ua8e0-\ua8f1\ua92b-\ua92d\ua953\ua9b3\ua9c0\uaab0\uaab2-\uaab4\uaab7-\uaab8\uaabe-\uaabf\uaac1\uaaf6\uabed\ufb1e\ufe20-\ufe2f\u{101fd}\u{102e0}\u{10376}-\u{1037a}\u{10a0d}\u{10a0f}\u{10a38}-\u{10a3a}\u{10a3f}\u{10ae5}-\u{10ae6}\u{10d24}-\u{10d27}\u{10d69}-\u{10d6d}\u{10eab}-\u{10eac}\u{10efa}-\u{10efb}\u{10efd}-\u{10eff}\u{10f46}-\u{10f50}\u{10f82}-\u{10f85}\u{11046}\u{11070}\u{1107f}\u{110b9}-\u{110ba}\u{11100}-\u{11102}\u{11133}-\u{11134}\u{11173}\u{111c0}\u{111ca}\u{11235}-\u{11236}\u{112e9}-\u{112ea}\u{1133b}-\u{1133c}\u{1134d}\u{11366}-\u{1136c}\u{11370}-\u{11374}\u{113ce}-\u{113d0}\u{11442}\u{11446}\u{1145e}\u{114c2}-\u{114c3}\u{115bf}-\u{115c0}\u{1163f}\u{116b6}-\u{116b7}\u{1172b}\u{11839}-\u{1183a}\u{1193d}-\u{1193e}\u{11943}\u{119e0}\u{11a34}\u{11a47}\u{11a99}\u{11c3f}\u{11d42}\u{11d44}-\u{11d45}\u{11d97}\u{11f41}-\u{11f42}\u{1612f}\u{16af0}-\u{16af4}\u{16b30}-\u{16b36}\u{16ff0}-\u{16ff1}\u{1bc9e}\u{1d165}-\u{1d169}\u{1d16d}-\u{1d172}\u{1d17b}-\u{1d182}\u{1d185}-\u{1d18b}\u{1d1aa}-\u{1d1ad}\u{1d242}-\u{1d244}\u{1e000}-\u{1e006}\u{1e008}-\u{1e018}\u{1e01b}-\u{1e021}\u{1e023}-\u{1e024}\u{1e026}-\u{1e02a}\u{1e08f}\u{1e130}-\u{1e136}\u{1e2ae}\u{1e2ec}-\u{1e2ef}\u{1e4ec}-\u{1e4ef}\u{1e5ee}-\u{1e5ef}\u{1e6e3}\u{1e6e6}\u{1e6ee}-\u{1e6ef}\u{1e6f5}\u{1e8d0}-\u{1e8d6}\u{1e944}-\u{1e94a}]/gu;
