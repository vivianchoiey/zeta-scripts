// ==UserScript==
// @name         제타 왓츠앱 테마
// @namespace    vivianchoiey-zeta-whatsapp
// @version      1.9.65
// @description  제타 채팅방을 왓츠앱처럼 — 테마 10종(🌿로 고르기·랜덤), 글자 크기 조절, 낙서 배경, 시간·읽음 표시, 엔터 전송, 채팅방 밖 화면도 테마
// @match        https://zeta-ai.io/*
// @match        https://frame.pingpong.ai/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://zeta-whatsapp-theme.vercel.app/zeta-whatsapp.user.js
// @downloadURL  https://zeta-whatsapp-theme.vercel.app/zeta-whatsapp.user.js
// ==/UserScript==


// 왓츠앱 테마 (제타) — 유저스크립트 본체
// 2026-11부터 제타 채팅방은 frame.pingpong.ai 프레임 안에서 그려짐 → 바깥 화면은 프레임을 화면 전체로 펼치고, 테마는 프레임 안에서 칠함
(function () {
  "use strict";
  var D = document;
  /* ───── 테마 10종 (고르면 저장, 랜덤도 가능) ───── */
  var DOODLE =
    "<svg xmlns='http://www.w3.org/2000/svg' width='520' height='520'><defs><g id='a'><path d='M-15 0q15-17 30 0-15 17-30 0Z'/><circle r='5'/></g><g id='b'><path d='M3-15l-9 15h7l-5 15 12-18h-7Z'/></g><g id='c'><path d='M0-14l13 7v14l-13 7-13-7v-14Z'/><circle cx='-4' cy='-3' r='1.6'/><circle cx='5' cy='4' r='1.6'/></g><g id='d'><path d='M0-6c6-9 17 0 9 8L0 12l-9-10c-8-8 3-17 9-8Z'/></g><g id='e'><path d='M0-11l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z'/></g><g id='f'><path d='M0-14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z'/></g><g id='g'><path d='M-14 8l2-15 7 7 5-10 5 10 7-7 2 15Z'/></g><g id='h'><path d='M-13 9c3-14 13-22 26-22-1 13-9 23-22 24Z'/><path d='M-10 7l17-15'/></g><g id='i'><path d='M0-14l11 13-10 16-12-16Z'/><path d='M-11-1h22M0-14v29'/></g><g id='j'><path d='M-15 0q4-6 8 0t8 0 8 0 7-2M-15 7q4-6 8 0t8 0 8 0 7-2'/></g><g id='k'><path d='M4-13a13 13 0 1 0 9 20 10 10 0 1 1-9-20Z'/></g><g id='l'><path d='M-4 9V-11l12-3v19'/><circle cx='-8' cy='9' r='4'/><circle cx='4' cy='5' r='4'/></g><g id='m'><path d='M-11-6h18v9a9 9 0 0 1-18 0Z'/><path d='M7-3h3a4 4 0 0 1 0 8h-4M-7-14q2 3 0 5M0-14q2 3 0 5'/></g><g id='n'><path d='M-13 7a6 6 0 0 1 1-12 8 8 0 0 1 15-3 6 6 0 0 1 10 5 5 5 0 0 1-1 10Z'/></g><g id='o'><path d='M-13-9h26v18h-26Z'/><path d='M-13-9l13 10 13-10'/></g><g id='p'><circle r='13'/><circle cx='-4' cy='-3' r='1.4'/><circle cx='4' cy='-3' r='1.4'/><path d='M-6 4q6 6 12 0'/></g><g id='q'><circle r='3.5'/><path d='M0-4c-5-12 5-12 0 0M4 0c12-5 12 5 0 0M0 4c5 12-5 12 0 0M-4 0c-12 5-12-5 0 0'/></g><g id='r'><path d='M-14-6h7l3-5h8l3 5h7v16h-28Z'/><circle cy='2' r='5'/></g><g id='s'><path d='M-12 10L10-12M10-12h-9M10-12v9'/></g><g id='t'><path d='M-6 6c-9-6-6-20 6-20s15 14 6 20v4h-12Z'/><path d='M-5 14h10'/></g><g id='u'><path d='M-14 1l28-12-9 25-5-9Z'/><path d='M0 5L14-11'/></g><g id='v'><path d='M0 0c-9-3-9-13 0-9 9-4 9 6 0 9 3 9 13 9 9 0 4-9-6-9-9 0-9 3-9 13 0 9Z'/><path d='M0 0q3 8 8 13'/></g><g id='w'><path d='M0 15c-8-10-11-15-11-20a11 11 0 0 1 22 0c0 5-3 10-11 20Z'/><circle cy='-5' r='4'/></g><g id='x'><path d='M-9 9c-3-7 3-14 7-17l2 10 3-12c1-3 5-2 5 1l-2 11 4-8c2-2 5-1 4 2l-5 14c-3 7-12 9-18-1Z'/></g><g id='y'><path d='M-10 0l6 7 14-15'/></g><g id='z'><circle r='6'/><path d='M0-14v4M0 10v4M-14 0h4M10 0h4M-10-10l3 3M7 7l3 3M-10 10l3-3M7-7l3-3'/></g><g id='za'><path d='M0-14c6 9 10 14 10 19a10 10 0 0 1-20 0c0-5 4-10 10-19Z'/></g><g id='zb'><circle cx='-7' r='6'/><path d='M-1 0h15M9 0v5M13 0v4'/></g><g id='zc'><circle r='1.8'/></g><g id='zd'><path d='M-4 0h8M0-4v8'/></g><g id='ze'><circle r='3.2'/></g><g id='zf'><path d='M0-5l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4Z'/></g><g id='zg'><path d='M-4 1q4-4 8 0'/></g></defs><g fill='none' stroke='#CDBFA3' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round' opacity='.6'><use href='#za' transform='translate(235 291) rotate(28) scale(1.17)'/><use href='#b' transform='translate(173 310) rotate(31) scale(1.13)'/><use href='#c' transform='translate(256 340) rotate(-15) scale(1.16)'/><use href='#t' transform='translate(219 353) rotate(17) scale(1.13)'/><use href='#d' transform='translate(195 264) rotate(17) scale(0.96)'/><use href='#m' transform='translate(238 382) rotate(-33) scale(1.11)'/><use href='#s' transform='translate(236 225) rotate(-32) scale(1.13)'/><use href='#e' transform='translate(265 181) rotate(-23) scale(0.97)'/><use href='#o' transform='translate(137 264) rotate(36) scale(0.96)'/><use href='#zb' transform='translate(237 140) rotate(-18) scale(1.05)'/><use href='#h' transform='translate(125 219) rotate(17) scale(0.97)'/><use href='#w' transform='translate(183 350) rotate(-29) scale(1.00)'/><use href='#v' transform='translate(242 91) rotate(7) scale(1.19)'/><use href='#y' transform='translate(197 224) rotate(34) scale(0.95)'/><use href='#f' transform='translate(209 319) rotate(-31) scale(1.10)'/><use href='#z' transform='translate(277 141) rotate(-37) scale(1.05)'/><use href='#n' transform='translate(278 222) rotate(-13) scale(1.00)'/><use href='#x' transform='translate(160 221) rotate(34) scale(1.07)'/><use href='#l' transform='translate(303 369) rotate(23) scale(1.02)'/><use href='#a' transform='translate(312 185) rotate(39) scale(1.17)'/><use href='#j' transform='translate(340 154) rotate(-38) scale(1.11)'/><use href='#g' transform='translate(147 342) rotate(18) scale(1.10)'/><use href='#r' transform='translate(192 391) rotate(30) scale(0.99)'/><use href='#q' transform='translate(143 403) rotate(27) scale(1.08)'/><use href='#k' transform='translate(112 296) rotate(37) scale(1.04)'/><use href='#i' transform='translate(114 363) rotate(-22) scale(1.09)'/><use href='#u' transform='translate(54 289) rotate(32) scale(1.00)'/><use href='#p' transform='translate(313 129) rotate(2) scale(1.13)'/><use href='#za' transform='translate(94 251) rotate(32) scale(1.03)'/><use href='#b' transform='translate(294 273) rotate(-13) scale(1.11)'/><use href='#c' transform='translate(216 191) rotate(-22) scale(0.96)'/><use href='#t' transform='translate(179 182) rotate(-32) scale(1.05)'/><use href='#d' transform='translate(187 91) rotate(26) scale(1.16)'/><use href='#m' transform='translate(148 163) rotate(-10) scale(0.98)'/><use href='#s' transform='translate(31 236) rotate(23) scale(0.97)'/><use href='#e' transform='translate(203 433) rotate(40) scale(1.14)'/><use href='#o' transform='translate(206 156) rotate(-20) scale(0.99)'/><use href='#zb' transform='translate(345 291) rotate(-29) scale(1.17)'/><use href='#h' transform='translate(280 94) rotate(-18) scale(1.10)'/><use href='#w' transform='translate(139 124) rotate(22) scale(1.00)'/><use href='#v' transform='translate(128 463) rotate(-14) scale(1.02)'/><use href='#y' transform='translate(254 458) rotate(-6) scale(1.16)'/><use href='#f' transform='translate(293 333) rotate(-27) scale(1.16)'/><use href='#z' transform='translate(91 413) rotate(-27) scale(1.09)'/><use href='#n' transform='translate(208 44) rotate(-14) scale(1.01)'/><use href='#x' transform='translate(396 139) rotate(-25) scale(1.13)'/><use href='#l' transform='translate(258 259) rotate(36) scale(0.99)'/><use href='#a' transform='translate(79 341) rotate(-23) scale(1.08)'/><use href='#j' transform='translate(387 320) rotate(-33) scale(1.11)'/><use href='#g' transform='translate(97 149) rotate(26) scale(0.96)'/><use href='#r' transform='translate(61 389) rotate(-9) scale(1.17)'/><use href='#q' transform='translate(90 -20) rotate(-17) scale(0.96)'/><use href='#q' transform='translate(90 500) rotate(-17) scale(0.96)'/><use href='#k' transform='translate(166 468) rotate(-8) scale(1.09)'/><use href='#i' transform='translate(362 86) rotate(18) scale(1.07)'/><use href='#u' transform='translate(256 -0) rotate(-36) scale(1.11)'/><use href='#u' transform='translate(256 520) rotate(-36) scale(1.11)'/><use href='#p' transform='translate(237 423) rotate(8) scale(1.08)'/><use href='#za' transform='translate(208 -8) rotate(-6) scale(0.98)'/><use href='#za' transform='translate(208 512) rotate(-6) scale(0.98)'/><use href='#b' transform='translate(268 305) rotate(-7) scale(0.98)'/><use href='#c' transform='translate(109 187) rotate(30) scale(1.14)'/><use href='#t' transform='translate(252 35) rotate(-18) scale(1.12)'/><use href='#d' transform='translate(355 198) rotate(-15) scale(1.11)'/><use href='#m' transform='translate(147 88) rotate(-12) scale(1.13)'/><use href='#s' transform='translate(31 347) rotate(11) scale(1.02)'/><use href='#e' transform='translate(292 426) rotate(33) scale(1.05)'/><use href='#o' transform='translate(104 67) rotate(40) scale(1.07)'/><use href='#zb' transform='translate(300 478) rotate(-35) scale(1.10)'/><use href='#h' transform='translate(320 93) rotate(-31) scale(1.18)'/><use href='#w' transform='translate(71 216) rotate(-18) scale(1.08)'/><use href='#v' transform='translate(35 157) rotate(-23) scale(1.08)'/><use href='#y' transform='translate(173 51) rotate(-28) scale(0.98)'/><use href='#f' transform='translate(139 36) rotate(-24) scale(1.14)'/><use href='#z' transform='translate(303 58) rotate(16) scale(1.00)'/><use href='#n' transform='translate(329 450) rotate(5) scale(1.05)'/><use href='#x' transform='translate(389 46) rotate(-23) scale(0.99)'/><use href='#l' transform='translate(427 105) rotate(5) scale(0.96)'/><use href='#a' transform='translate(27 201) rotate(-18) scale(1.17)'/><use href='#a' transform='translate(547 201) rotate(-18) scale(1.17)'/><use href='#j' transform='translate(-11 196) rotate(1) scale(1.18)'/><use href='#j' transform='translate(509 196) rotate(1) scale(1.18)'/><use href='#g' transform='translate(5 416) rotate(-17) scale(1.12)'/><use href='#g' transform='translate(525 416) rotate(-17) scale(1.12)'/><use href='#r' transform='translate(207 473) rotate(24) scale(1.07)'/><use href='#q' transform='translate(402 176) rotate(-1) scale(1.09)'/><use href='#k' transform='translate(101 110) rotate(26) scale(1.08)'/><use href='#i' transform='translate(436 158) rotate(-22) scale(1.07)'/><use href='#u' transform='translate(55 24) rotate(1) scale(1.07)'/><use href='#u' transform='translate(55 544) rotate(1) scale(1.07)'/><use href='#p' transform='translate(-12 382) rotate(-13) scale(1.16)'/><use href='#p' transform='translate(508 382) rotate(-13) scale(1.16)'/><use href='#za' transform='translate(334 38) rotate(7) scale(0.96)'/><use href='#b' transform='translate(154 -7) rotate(-33) scale(1.15)'/><use href='#b' transform='translate(154 513) rotate(-33) scale(1.15)'/><use href='#c' transform='translate(47 121) rotate(39) scale(1.17)'/><use href='#t' transform='translate(35 437) rotate(-12) scale(1.20)'/><use href='#d' transform='translate(312 235) rotate(-22) scale(1.16)'/><use href='#m' transform='translate(9 298) rotate(-32) scale(1.01)'/><use href='#m' transform='translate(529 298) rotate(-32) scale(1.01)'/><use href='#s' transform='translate(362 125) rotate(34) scale(1.07)'/><use href='#e' transform='translate(-21 120) rotate(-23) scale(1.00)'/><use href='#e' transform='translate(499 120) rotate(-23) scale(1.00)'/><use href='#o' transform='translate(340 356) rotate(24) scale(1.03)'/><use href='#zb' transform='translate(40 -8) rotate(-25) scale(1.05)'/><use href='#zb' transform='translate(40 512) rotate(-25) scale(1.05)'/><use href='#h' transform='translate(-17 250) rotate(9) scale(1.13)'/><use href='#h' transform='translate(503 250) rotate(9) scale(1.13)'/><use href='#w' transform='translate(60 62) rotate(18) scale(1.02)'/><use href='#v' transform='translate(104 13) rotate(-29) scale(1.10)'/><use href='#v' transform='translate(104 533) rotate(-29) scale(1.10)'/><use href='#y' transform='translate(422 70) rotate(-5) scale(1.12)'/><use href='#f' transform='translate(301 19) rotate(-24) scale(1.15)'/><use href='#f' transform='translate(301 539) rotate(-24) scale(1.15)'/><use href='#z' transform='translate(447 204) rotate(-6) scale(1.17)'/><use href='#n' transform='translate(404 2) rotate(-13) scale(1.18)'/><use href='#n' transform='translate(404 522) rotate(-13) scale(1.18)'/><use href='#x' transform='translate(368 478) rotate(36) scale(1.17)'/><use href='#l' transform='translate(378 372) rotate(3) scale(1.16)'/><use href='#a' transform='translate(383 234) rotate(-35) scale(1.12)'/><use href='#j' transform='translate(331 -19) rotate(-7) scale(1.00)'/><use href='#j' transform='translate(331 501) rotate(-7) scale(1.00)'/><use href='#g' transform='translate(456 260) rotate(-6) scale(1.11)'/><use href='#r' transform='translate(321 405) rotate(26) scale(1.18)'/><use href='#q' transform='translate(366 408) rotate(28) scale(1.06)'/><use href='#k' transform='translate(5 82) rotate(-5) scale(1.01)'/><use href='#k' transform='translate(525 82) rotate(-5) scale(1.01)'/><use href='#i' transform='translate(465 58) rotate(16) scale(1.01)'/><use href='#u' transform='translate(351 250) rotate(16) scale(0.97)'/><use href='#p' transform='translate(444 9) rotate(-29) scale(1.06)'/><use href='#p' transform='translate(444 529) rotate(-29) scale(1.06)'/><use href='#za' transform='translate(416 390) rotate(12) scale(1.06)'/><use href='#b' transform='translate(456 317) rotate(31) scale(0.96)'/><use href='#c' transform='translate(-1 151) rotate(29) scale(0.96)'/><use href='#c' transform='translate(519 151) rotate(29) scale(0.96)'/><use href='#t' transform='translate(418 243) rotate(-7) scale(1.07)'/><use href='#d' transform='translate(364 17) rotate(-9) scale(1.06)'/><use href='#d' transform='translate(364 537) rotate(-9) scale(1.06)'/><use href='#m' transform='translate(-4 344) rotate(24) scale(1.09)'/><use href='#m' transform='translate(516 344) rotate(24) scale(1.09)'/><use href='#s' transform='translate(412 353) rotate(-14) scale(1.03)'/><use href='#e' transform='translate(470 177) rotate(30) scale(1.01)'/><use href='#o' transform='translate(414 428) rotate(-29) scale(1.06)'/><use href='#zb' transform='translate(6 40) rotate(-35) scale(1.11)'/><use href='#zb' transform='translate(526 40) rotate(-35) scale(1.11)'/><use href='#h' transform='translate(489 289) rotate(-6) scale(1.03)'/><use href='#w' transform='translate(422 299) rotate(10) scale(1.07)'/><use href='#v' transform='translate(392 273) rotate(-32) scale(0.96)'/><use href='#y' transform='translate(468 142) rotate(29) scale(1.19)'/><use href='#f' transform='translate(439 468) rotate(-10) scale(0.99)'/><use href='#z' transform='translate(74 454) rotate(-1) scale(1.02)'/><use href='#n' transform='translate(-21 -4) rotate(2) scale(1.16)'/><use href='#n' transform='translate(-21 516) rotate(2) scale(1.16)'/><use href='#n' transform='translate(499 -4) rotate(2) scale(1.16)'/><use href='#n' transform='translate(499 516) rotate(2) scale(1.16)'/><use href='#x' transform='translate(489 478) rotate(36) scale(0.97)'/><use href='#l' transform='translate(-22 441) rotate(34) scale(0.99)'/><use href='#l' transform='translate(498 441) rotate(34) scale(0.99)'/><use href='#a' transform='translate(450 359) rotate(38) scale(0.96)'/><use href='#j' transform='translate(466 413) rotate(-11) scale(1.18)'/><use href='#g' transform='translate(25 385) rotate(10) scale(1.08)'/><use href='#g' transform='translate(545 385) rotate(10) scale(1.08)'/><use href='#r' transform='translate(401 465) rotate(18) scale(1.17)'/><use href='#q' transform='translate(70 175) rotate(-11) scale(1.17)'/><use href='#k' transform='translate(16 478) rotate(19) scale(1.02)'/><use href='#k' transform='translate(536 478) rotate(19) scale(1.02)'/><use href='#i' transform='translate(488 29) rotate(28) scale(1.03)'/><use href='#i' transform='translate(488 549) rotate(28) scale(1.03)'/><use href='#u' transform='translate(466 102) rotate(-8) scale(1.09)'/><use href='#p' transform='translate(473 230) rotate(7) scale(1.16)'/><use href='#zf' transform='translate(35 45) rotate(257) scale(1.08)'/><use href='#zd' transform='translate(273 41) rotate(243) scale(1.07)'/><use href='#ze' transform='translate(31 100) rotate(269) scale(0.97)'/><use href='#ze' transform='translate(210 123) rotate(84) scale(0.86)'/><use href='#zg' transform='translate(-5 322) rotate(56) scale(1.19)'/><use href='#zg' transform='translate(515 322) rotate(56) scale(1.19)'/><use href='#ze' transform='translate(191 28) rotate(216) scale(0.87)'/><use href='#ze' transform='translate(191 548) rotate(216) scale(0.87)'/><use href='#zd' transform='translate(110 90) rotate(294) scale(1.02)'/><use href='#zd' transform='translate(386 18) rotate(149) scale(0.93)'/><use href='#zd' transform='translate(386 538) rotate(149) scale(0.93)'/><use href='#zf' transform='translate(-9 14) rotate(23) scale(0.96)'/><use href='#zf' transform='translate(-9 534) rotate(23) scale(0.96)'/><use href='#zf' transform='translate(511 14) rotate(23) scale(0.96)'/><use href='#zf' transform='translate(511 534) rotate(23) scale(0.96)'/><use href='#zd' transform='translate(235 16) rotate(15) scale(0.92)'/><use href='#zd' transform='translate(235 536) rotate(15) scale(0.92)'/><use href='#zg' transform='translate(77 368) rotate(169) scale(0.88)'/><use href='#zc' transform='translate(83 434) rotate(227) scale(0.95)'/><use href='#ze' transform='translate(282 201) rotate(152) scale(1.20)'/><use href='#zc' transform='translate(231 334) rotate(341) scale(0.98)'/><use href='#zc' transform='translate(351 440) rotate(136) scale(0.92)'/><use href='#zg' transform='translate(63 141) rotate(201) scale(1.06)'/><use href='#zg' transform='translate(401 103) rotate(196) scale(1.06)'/><use href='#zd' transform='translate(386 400) rotate(220) scale(1.14)'/><use href='#ze' transform='translate(58 423) rotate(71) scale(1.12)'/><use href='#zd' transform='translate(410 31) rotate(25) scale(1.14)'/><use href='#zf' transform='translate(465 32) rotate(295) scale(1.00)'/><use href='#zd' transform='translate(356 42) rotate(322) scale(1.11)'/><use href='#zg' transform='translate(-15 272) rotate(144) scale(0.96)'/><use href='#zg' transform='translate(505 272) rotate(144) scale(0.96)'/><use href='#ze' transform='translate(-27 312) rotate(300) scale(0.89)'/><use href='#ze' transform='translate(493 312) rotate(300) scale(0.89)'/><use href='#ze' transform='translate(308 293) rotate(75) scale(1.17)'/><use href='#zd' transform='translate(155 185) rotate(50) scale(1.00)'/><use href='#zd' transform='translate(76 38) rotate(322) scale(0.98)'/><use href='#zd' transform='translate(390 85) rotate(342) scale(1.07)'/><use href='#zf' transform='translate(313 207) rotate(63) scale(1.03)'/><use href='#zd' transform='translate(104 324) rotate(120) scale(0.99)'/><use href='#zd' transform='translate(383 443) rotate(280) scale(1.12)'/><use href='#zf' transform='translate(-19 55) rotate(247) scale(0.96)'/><use href='#zf' transform='translate(501 55) rotate(247) scale(0.96)'/><use href='#zd' transform='translate(338 132) rotate(142) scale(1.11)'/><use href='#zc' transform='translate(339 215) rotate(233) scale(1.14)'/><use href='#zg' transform='translate(29 15) rotate(128) scale(1.19)'/><use href='#zg' transform='translate(29 535) rotate(128) scale(1.19)'/><use href='#zg' transform='translate(549 15) rotate(128) scale(1.19)'/><use href='#zg' transform='translate(549 535) rotate(128) scale(1.19)'/><use href='#zd' transform='translate(362 -10) rotate(328) scale(0.93)'/><use href='#zd' transform='translate(362 510) rotate(328) scale(0.93)'/><use href='#ze' transform='translate(59 362) rotate(51) scale(1.05)'/><use href='#zg' transform='translate(290 170) rotate(160) scale(1.14)'/><use href='#zd' transform='translate(424 272) rotate(263) scale(1.09)'/><use href='#zd' transform='translate(456 450) rotate(142) scale(0.90)'/><use href='#zd' transform='translate(427 129) rotate(155) scale(1.16)'/><use href='#zc' transform='translate(285 186) rotate(104) scale(0.91)'/><use href='#ze' transform='translate(5 455) rotate(264) scale(1.11)'/><use href='#ze' transform='translate(525 455) rotate(264) scale(1.11)'/><use href='#zf' transform='translate(271 419) rotate(236) scale(0.95)'/><use href='#zd' transform='translate(439 -22) rotate(236) scale(0.93)'/><use href='#zd' transform='translate(439 498) rotate(236) scale(0.93)'/><use href='#zg' transform='translate(209 291) rotate(302) scale(1.10)'/><use href='#zf' transform='translate(465 391) rotate(285) scale(0.88)'/><use href='#zc' transform='translate(-2 173) rotate(159) scale(0.88)'/><use href='#zc' transform='translate(518 173) rotate(159) scale(0.88)'/><use href='#zd' transform='translate(202 65) rotate(30) scale(1.04)'/><use href='#zf' transform='translate(229 41) rotate(338) scale(1.05)'/><use href='#zd' transform='translate(411 206) rotate(50) scale(1.16)'/><use href='#zg' transform='translate(259 378) rotate(227) scale(1.06)'/><use href='#zc' transform='translate(260 -28) rotate(289) scale(1.00)'/><use href='#zc' transform='translate(260 492) rotate(289) scale(1.00)'/><use href='#zd' transform='translate(235 483) rotate(317) scale(1.05)'/><use href='#ze' transform='translate(225 247) rotate(84) scale(0.97)'/><use href='#zc' transform='translate(-0 130) rotate(54) scale(1.19)'/><use href='#zc' transform='translate(520 130) rotate(54) scale(1.19)'/><use href='#zf' transform='translate(444 237) rotate(339) scale(1.00)'/><use href='#zg' transform='translate(475 -2) rotate(185) scale(0.85)'/><use href='#zg' transform='translate(475 518) rotate(185) scale(0.85)'/><use href='#ze' transform='translate(274 12) rotate(297) scale(1.00)'/><use href='#ze' transform='translate(274 532) rotate(297) scale(1.00)'/><use href='#ze' transform='translate(-12 222) rotate(229) scale(1.10)'/><use href='#ze' transform='translate(508 222) rotate(229) scale(1.10)'/><use href='#ze' transform='translate(449 127) rotate(32) scale(0.98)'/><use href='#zc' transform='translate(215 271) rotate(159) scale(1.14)'/><use href='#zg' transform='translate(44 463) rotate(258) scale(1.04)'/><use href='#zc' transform='translate(338 424) rotate(115) scale(0.93)'/><use href='#zc' transform='translate(304 -16) rotate(12) scale(0.99)'/><use href='#zc' transform='translate(304 504) rotate(12) scale(0.99)'/><use href='#zd' transform='translate(251 65) rotate(55) scale(1.07)'/><use href='#zd' transform='translate(218 73) rotate(114) scale(0.86)'/><use href='#ze' transform='translate(320 -1) rotate(139) scale(1.18)'/><use href='#ze' transform='translate(320 519) rotate(139) scale(1.18)'/><use href='#zc' transform='translate(386 201) rotate(267) scale(1.03)'/><use href='#zd' transform='translate(419 191) rotate(225) scale(1.09)'/><use href='#zg' transform='translate(233 165) rotate(240) scale(1.11)'/><use href='#zf' transform='translate(327 202) rotate(66) scale(0.94)'/><use href='#zf' transform='translate(485 338) rotate(117) scale(1.16)'/><use href='#zd' transform='translate(52 257) rotate(297) scale(0.93)'/><use href='#zd' transform='translate(76 289) rotate(231) scale(1.10)'/><use href='#zg' transform='translate(370 435) rotate(280) scale(1.13)'/><use href='#zc' transform='translate(434 -10) rotate(61) scale(1.14)'/><use href='#zc' transform='translate(434 510) rotate(61) scale(1.14)'/><use href='#ze' transform='translate(458 -25) rotate(81) scale(1.13)'/><use href='#ze' transform='translate(458 495) rotate(81) scale(1.13)'/><use href='#ze' transform='translate(322 475) rotate(146) scale(1.10)'/><use href='#zd' transform='translate(275 245) rotate(304) scale(1.07)'/><use href='#zc' transform='translate(446 427) rotate(270) scale(0.94)'/><use href='#ze' transform='translate(419 -17) rotate(49) scale(1.03)'/><use href='#ze' transform='translate(419 503) rotate(49) scale(1.03)'/><use href='#zd' transform='translate(118 421) rotate(281) scale(0.85)'/><use href='#zf' transform='translate(88 376) rotate(203) scale(1.19)'/><use href='#zc' transform='translate(486 324) rotate(91) scale(0.92)'/><use href='#zg' transform='translate(119 252) rotate(114) scale(1.16)'/><use href='#zd' transform='translate(56 100) rotate(98) scale(1.03)'/><use href='#ze' transform='translate(431 323) rotate(113) scale(1.10)'/><use href='#zg' transform='translate(489 138) rotate(301) scale(1.15)'/><use href='#zd' transform='translate(133 67) rotate(327) scale(1.19)'/><use href='#ze' transform='translate(66 -15) rotate(91) scale(0.89)'/><use href='#ze' transform='translate(66 505) rotate(91) scale(0.89)'/><use href='#zf' transform='translate(378 345) rotate(136) scale(0.97)'/><use href='#zc' transform='translate(444 395) rotate(105) scale(0.93)'/><use href='#zd' transform='translate(346 59) rotate(31) scale(0.90)'/><use href='#zc' transform='translate(105 467) rotate(227) scale(0.96)'/><use href='#zd' transform='translate(407 331) rotate(180) scale(1.15)'/><use href='#zg' transform='translate(347 326) rotate(342) scale(0.89)'/><use href='#zc' transform='translate(183 286) rotate(105) scale(0.88)'/><use href='#ze' transform='translate(24 274) rotate(104) scale(1.08)'/><use href='#ze' transform='translate(544 274) rotate(104) scale(1.08)'/><use href='#zg' transform='translate(274 116) rotate(274) scale(0.94)'/><use href='#zf' transform='translate(118 154) rotate(23) scale(0.91)'/><use href='#ze' transform='translate(90 198) rotate(161) scale(1.09)'/><use href='#zf' transform='translate(144 321) rotate(197) scale(0.97)'/><use href='#zc' transform='translate(219 110) rotate(174) scale(1.04)'/><use href='#ze' transform='translate(-21 96) rotate(298) scale(1.06)'/><use href='#ze' transform='translate(499 96) rotate(298) scale(1.06)'/><use href='#zd' transform='translate(87 390) rotate(325) scale(0.94)'/><use href='#zc' transform='translate(85 128) rotate(199) scale(1.04)'/><use href='#zg' transform='translate(279 397) rotate(207) scale(0.95)'/><use href='#ze' transform='translate(329 252) rotate(210) scale(1.11)'/><use href='#zg' transform='translate(221 455) rotate(186) scale(1.13)'/><use href='#zc' transform='translate(125 -9) rotate(162) scale(0.94)'/><use href='#zc' transform='translate(125 511) rotate(162) scale(0.94)'/><use href='#ze' transform='translate(164 145) rotate(58) scale(0.96)'/><use href='#zc' transform='translate(70 260) rotate(45) scale(1.08)'/><use href='#zg' transform='translate(139 185) rotate(140) scale(1.19)'/><use href='#ze' transform='translate(166 245) rotate(30) scale(0.92)'/><use href='#zg' transform='translate(380 156) rotate(213) scale(0.99)'/><use href='#zg' transform='translate(281 461) rotate(142) scale(0.86)'/><use href='#zg' transform='translate(443 178) rotate(106) scale(1.01)'/><use href='#ze' transform='translate(300 80) rotate(52) scale(1.17)'/><use href='#zc' transform='translate(-6 -30) rotate(328) scale(1.07)'/><use href='#zc' transform='translate(-6 490) rotate(328) scale(1.07)'/><use href='#zc' transform='translate(514 -30) rotate(328) scale(1.07)'/><use href='#zc' transform='translate(514 490) rotate(328) scale(1.07)'/><use href='#zg' transform='translate(229 268) rotate(335) scale(0.88)'/><use href='#zc' transform='translate(488 153) rotate(133) scale(0.92)'/><use href='#zd' transform='translate(344 97) rotate(236) scale(1.04)'/><use href='#zg' transform='translate(376 291) rotate(123) scale(0.92)'/><use href='#zg' transform='translate(15 168) rotate(135) scale(1.08)'/><use href='#zg' transform='translate(535 168) rotate(135) scale(1.08)'/><use href='#zd' transform='translate(177 -5) rotate(97) scale(1.13)'/><use href='#zd' transform='translate(177 515) rotate(97) scale(1.13)'/><use href='#zf' transform='translate(83 277) rotate(167) scale(1.04)'/><use href='#zg' transform='translate(212 89) rotate(189) scale(1.13)'/><use href='#zc' transform='translate(386 101) rotate(227) scale(0.92)'/><use href='#zg' transform='translate(487 71) rotate(256) scale(1.04)'/><use href='#zd' transform='translate(278 368) rotate(167) scale(1.03)'/><use href='#zg' transform='translate(179 241) rotate(61) scale(1.03)'/><use href='#zd' transform='translate(307 164) rotate(343) scale(0.88)'/><use href='#ze' transform='translate(27 61) rotate(84) scale(0.94)'/><use href='#ze' transform='translate(547 61) rotate(84) scale(0.94)'/><use href='#zg' transform='translate(216 24) rotate(138) scale(1.05)'/><use href='#zg' transform='translate(216 544) rotate(138) scale(1.05)'/><use href='#zc' transform='translate(332 15) rotate(159) scale(0.98)'/><use href='#zc' transform='translate(332 535) rotate(159) scale(0.98)'/><use href='#zf' transform='translate(418 138) rotate(163) scale(1.00)'/><use href='#zc' transform='translate(321 279) rotate(321) scale(0.85)'/><use href='#ze' transform='translate(463 469) rotate(150) scale(1.00)'/><use href='#ze' transform='translate(41 403) rotate(134) scale(1.02)'/><use href='#zf' transform='translate(487 395) rotate(84) scale(1.01)'/><use href='#zc' transform='translate(425 450) rotate(179) scale(1.01)'/><use href='#zg' transform='translate(44 486) rotate(340) scale(1.02)'/><use href='#zg' transform='translate(172 430) rotate(214) scale(0.89)'/><use href='#zg' transform='translate(145 306) rotate(17) scale(1.17)'/><use href='#zd' transform='translate(363 350) rotate(263) scale(0.99)'/><use href='#ze' transform='translate(336 235) rotate(75) scale(0.95)'/><use href='#zg' transform='translate(157 26) rotate(100) scale(1.14)'/><use href='#zg' transform='translate(157 546) rotate(100) scale(1.14)'/><use href='#zd' transform='translate(11 329) rotate(149) scale(0.88)'/><use href='#zd' transform='translate(531 329) rotate(149) scale(0.88)'/><use href='#ze' transform='translate(160 424) rotate(56) scale(0.96)'/><use href='#zc' transform='translate(326 373) rotate(108) scale(1.12)'/><use href='#zg' transform='translate(473 -15) rotate(310) scale(1.16)'/><use href='#zg' transform='translate(473 505) rotate(310) scale(1.16)'/><use href='#zd' transform='translate(99 443) rotate(43) scale(0.97)'/><use href='#zf' transform='translate(71 105) rotate(316) scale(1.16)'/><use href='#zd' transform='translate(-13 403) rotate(272) scale(1.05)'/><use href='#zd' transform='translate(507 403) rotate(272) scale(1.05)'/><use href='#zg' transform='translate(228 1) rotate(157) scale(1.09)'/><use href='#zg' transform='translate(228 521) rotate(157) scale(1.09)'/><use href='#zg' transform='translate(431 340) rotate(27) scale(1.13)'/><use href='#zf' transform='translate(314 152) rotate(252) scale(0.95)'/><use href='#zg' transform='translate(260 236) rotate(274) scale(1.01)'/><use href='#zd' transform='translate(159 379) rotate(113) scale(0.96)'/><use href='#zc' transform='translate(118 397) rotate(267) scale(1.19)'/><use href='#zg' transform='translate(53 351) rotate(80) scale(1.12)'/><use href='#zf' transform='translate(117 333) rotate(338) scale(1.00)'/><use href='#ze' transform='translate(158 113) rotate(117) scale(1.03)'/><use href='#zg' transform='translate(-25 81) rotate(307) scale(1.06)'/><use href='#zg' transform='translate(495 81) rotate(307) scale(1.06)'/><use href='#zc' transform='translate(226 -20) rotate(5) scale(0.96)'/><use href='#zc' transform='translate(226 500) rotate(5) scale(0.96)'/><use href='#zc' transform='translate(243 180) rotate(188) scale(1.06)'/><use href='#ze' transform='translate(278 -13) rotate(117) scale(0.94)'/><use href='#ze' transform='translate(278 507) rotate(117) scale(0.94)'/><use href='#zg' transform='translate(401 73) rotate(273) scale(1.19)'/><use href='#zd' transform='translate(485 194) rotate(67) scale(0.97)'/><use href='#ze' transform='translate(462 438) rotate(301) scale(0.98)'/><use href='#ze' transform='translate(-22 164) rotate(183) scale(0.99)'/><use href='#ze' transform='translate(498 164) rotate(183) scale(0.99)'/><use href='#zf' transform='translate(143 426) rotate(107) scale(0.91)'/><use href='#zf' transform='translate(480 374) rotate(280) scale(1.15)'/><use href='#zd' transform='translate(257 405) rotate(70) scale(0.89)'/><use href='#ze' transform='translate(49 86) rotate(274) scale(0.90)'/><use href='#zg' transform='translate(383 113) rotate(297) scale(0.90)'/><use href='#ze' transform='translate(73 483) rotate(104) scale(1.12)'/><use href='#zd' transform='translate(1 268) rotate(124) scale(0.91)'/><use href='#zd' transform='translate(521 268) rotate(124) scale(0.91)'/><use href='#ze' transform='translate(72 309) rotate(123) scale(0.87)'/><use href='#ze' transform='translate(18 141) rotate(305) scale(1.04)'/><use href='#ze' transform='translate(538 141) rotate(305) scale(1.04)'/><use href='#zc' transform='translate(18 -4) rotate(42) scale(1.18)'/><use href='#zc' transform='translate(18 516) rotate(42) scale(1.18)'/><use href='#zc' transform='translate(538 -4) rotate(42) scale(1.18)'/><use href='#zc' transform='translate(538 516) rotate(42) scale(1.18)'/><use href='#zg' transform='translate(183 -27) rotate(227) scale(1.03)'/><use href='#zg' transform='translate(183 493) rotate(227) scale(1.03)'/><use href='#zf' transform='translate(381 172) rotate(279) scale(0.98)'/><use href='#zc' transform='translate(200 367) rotate(271) scale(0.92)'/><use href='#zf' transform='translate(322 71) rotate(286) scale(1.15)'/><use href='#zg' transform='translate(85 303) rotate(268) scale(0.92)'/><use href='#zf' transform='translate(195 119) rotate(99) scale(1.13)'/><use href='#zd' transform='translate(11 218) rotate(291) scale(1.03)'/><use href='#zd' transform='translate(531 218) rotate(291) scale(1.03)'/><use href='#zc' transform='translate(57 333) rotate(38) scale(1.03)'/><use href='#ze' transform='translate(149 243) rotate(9) scale(1.08)'/><use href='#zd' transform='translate(470 302) rotate(41) scale(1.04)'/><use href='#zf' transform='translate(7 369) rotate(212) scale(1.19)'/><use href='#zf' transform='translate(527 369) rotate(212) scale(1.19)'/><use href='#zd' transform='translate(277 62) rotate(4) scale(1.16)'/><use href='#zf' transform='translate(285 1) rotate(301) scale(0.90)'/><use href='#zf' transform='translate(285 521) rotate(301) scale(0.90)'/><use href='#ze' transform='translate(91 228) rotate(246) scale(0.88)'/><use href='#zf' transform='translate(146 443) rotate(313) scale(1.19)'/><use href='#zg' transform='translate(348 381) rotate(223) scale(0.92)'/><use href='#zf' transform='translate(247 -30) rotate(112) scale(1.06)'/><use href='#zf' transform='translate(247 490) rotate(112) scale(1.06)'/><use href='#zg' transform='translate(49 187) rotate(285) scale(0.97)'/><use href='#zg' transform='translate(273 382) rotate(258) scale(1.14)'/><use href='#zf' transform='translate(438 85) rotate(82) scale(1.10)'/><use href='#zc' transform='translate(110 -26) rotate(207) scale(1.13)'/><use href='#zc' transform='translate(110 494) rotate(207) scale(1.13)'/><use href='#zd' transform='translate(230 471) rotate(321) scale(1.18)'/><use href='#zd' transform='translate(8 237) rotate(252) scale(1.15)'/><use href='#zd' transform='translate(528 237) rotate(252) scale(1.15)'/><use href='#ze' transform='translate(425 26) rotate(304) scale(0.87)'/><use href='#ze' transform='translate(425 546) rotate(304) scale(0.87)'/><use href='#zc' transform='translate(174 113) rotate(31) scale(1.08)'/><use href='#zc' transform='translate(49 315) rotate(80) scale(1.04)'/><use href='#ze' transform='translate(127 97) rotate(312) scale(1.19)'/><use href='#ze' transform='translate(-28 217) rotate(59) scale(0.94)'/><use href='#ze' transform='translate(492 217) rotate(59) scale(0.94)'/><use href='#ze' transform='translate(312 305) rotate(305) scale(1.13)'/></g></svg>";
  /* 내 말풍선 ✓✓: 글자(::before 절대위치) 대신 시간 줄 오른쪽 배경 그림으로 — 캡처해도 위로 안 튐 */
  var WA_TICK = function (c) { return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 11'><path d='M1 6.2l2.6 2.6L9.2 2.6' fill='none' stroke='" + c + "' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/><path d='M6.6 8.4l.6.4L12.8 2.6' fill='none' stroke='" + c + "' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/></svg>") + '")'; };
  var THEMES = {
    classic:  { n: "클래식",   bg: "#EFEAE2", dd: "#CDBFA3", hb: "#F0EDE6", pn: "#F0F2F5", gr: "#21A963", tx: "#111B21", sub: "#667781", ub: "#D9FDD3", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF5CC", nt: "#4A4135", tick: "#53BDEB", em: "#3B4A54", chip: "#F0F2F5", line: "#E3E3E3" },
    dark:     { n: "다크",     bg: "#0B141A", dd: "#1C2A31", hb: "#202C33", pn: "#202C33", gr: "#00A884", tx: "#E9EDEF", sub: "#8696A0", ub: "#005C4B", cb: "#202C33", btn: "#2A3942", nb: "#1F2A30", nt: "#FFD279", tick: "#53BDEB", em: "#C3CDD2", chip: "#2A3942", line: "#2F3B43" },
    mint:     { n: "민트",     bg: "#E3F4EE", dd: "#A9D8C7", hb: "#F1FAF6", pn: "#EAF6F1", gr: "#14A37F", tx: "#10201B", sub: "#5E7A70", ub: "#C7F0E2", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF6D2", nt: "#4A4135", tick: "#1FA7D9", em: "#36504A", chip: "#E6F3EE", line: "#D3E8E0" },
    lavender: { n: "라벤더",   bg: "#ECE8F6", dd: "#C9BFE6", hb: "#F5F2FB", pn: "#F1EEF9", gr: "#7C5CC4", tx: "#1C1530", sub: "#716A86", ub: "#E2D9FA", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF5DA", nt: "#4A4135", tick: "#7C5CC4", em: "#463D5E", chip: "#EEEAF8", line: "#DDD6EF" },
    sakura:   { n: "벚꽃",     bg: "#F9E9EE", dd: "#EBC2CF", hb: "#FDF4F6", pn: "#FBEEF2", gr: "#E0608A", tx: "#2A1219", sub: "#8A6B74", ub: "#FFD9E5", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF6DD", nt: "#4A4135", tick: "#E0608A", em: "#5A3C45", chip: "#FBEEF2", line: "#F0D6DE" },
    sky:      { n: "하늘",     bg: "#E4F0FA", dd: "#B4D2EC", hb: "#F2F8FD", pn: "#EAF3FB", gr: "#2F8FDB", tx: "#0F1D2A", sub: "#62778A", ub: "#D3E9FB", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF6D6", nt: "#4A4135", tick: "#2F8FDB", em: "#3A4D5E", chip: "#E7F1FA", line: "#D2E2F0" },
    lemon:    { n: "레몬",     bg: "#FBF6DC", dd: "#E7DA9C", hb: "#FEFBEA", pn: "#FCF8E6", gr: "#D4A300", tx: "#221D08", sub: "#7E7655", ub: "#FFF1A8", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFFFFF", nt: "#5A5130", tick: "#E0A800", em: "#4D4630", chip: "#F8F2D6", line: "#EDE5BF" },
    coral:    { n: "코랄",     bg: "#FCEBE4", dd: "#F1C3B2", hb: "#FEF5F1", pn: "#FCF0EA", gr: "#F06B4F", tx: "#2A140F", sub: "#8C6E66", ub: "#FFDCCF", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FFF6DA", nt: "#4A4135", tick: "#F06B4F", em: "#5C4039", chip: "#FBEEE8", line: "#F1D8CE" },
    mocha:    { n: "모카",     bg: "#EDE3D9", dd: "#CDB9A4", hb: "#F6F0EA", pn: "#F2EBE3", gr: "#8B5E3C", tx: "#22170F", sub: "#7B6B5D", ub: "#E8D5C1", cb: "#FFFFFF", btn: "#FFFFFF", nb: "#FBF3DC", nt: "#4A4135", tick: "#8B5E3C", em: "#4E4034", chip: "#F1E9E0", line: "#E1D4C6" },
    midnight: { n: "미드나잇", bg: "#141A2E", dd: "#243052", hb: "#1C2440", pn: "#1C2440", gr: "#6C8CFF", tx: "#E6E9F5", sub: "#98A0C0", ub: "#2E3D7A", cb: "#1E2742", btn: "#26305A", nb: "#232B48", nt: "#FFD98A", tick: "#8FB0FF", em: "#C5CBE3", chip: "#26305A", line: "#2C3658" }
  };
  if (location.hostname !== "frame.pingpong.ai") {
    if (window.top !== window || window.__waTop) return;
    window.__waTop = 1;
    var ts = D.createElement("style");
    ts.id = "wa-top";
    ts.textContent =
      'html.wa-room iframe[src*="frame.pingpong.ai"]:not([src*="warm.html"]){position:fixed!important;inset:0!important;width:100vw!important;height:100%!important;max-width:none!important;z-index:2147480000!important;border:0!important;background:#EFEAE2!important}';
    (D.head || D.documentElement).appendChild(ts);
    // 채팅 프레임 안은 저장소가 새로고침마다 지워져서, 고른 테마는 바깥(zeta-ai.io)에 저장해 둠
    // 배경 사진: 방마다 따로(wa-bg-room:방ID) 또는 전체(wa-bg-all). 사진은 프레임에서 줄여서 보내 줌
    function roomId() { var m = location.pathname.match(/\/rooms\/([\w-]+)/); return m ? m[1] : ""; }
    function bgState() {
      var r = roomId(), room = null, all = null, p = "";
      try { room = r ? localStorage.getItem("wa-bg-room:" + r) : null; all = localStorage.getItem("wa-bg-all"); p = localStorage.getItem(room ? "wa-bgp-room:" + r : "wa-bgp-all") || ""; } catch (err) {}
      return { bg: room || all || "", bgFrom: room ? "room" : all ? "all" : "", bgp: (room || all) ? p : "" };
    }
    /* 일코 모드 상단바용 캐릭터 이름: 방 정보에서 캐릭터 이름을 받아 방별로 저장 */
    var cnBusy = "";
    function fetchCn() {
      var r = roomId();
      if (!r || cnBusy === r) return;
      try { if (localStorage.getItem("wa-cn:" + r)) return; } catch (e) {}
      cnBusy = r;
      var toks = [];
      function add(v) { var m = String(v || "").match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g); if (m) m.forEach(function (t) { if (toks.indexOf(t) < 0) toks.push(t); }); }
      try { for (var i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); } catch (e) {}
      try { add(decodeURIComponent(document.cookie)); } catch (e) {}
      var tries = toks.slice(0, 4).map(function (t) { return "Bearer " + t; }).concat([""]);
      (function next(k) {
        if (k >= tries.length) { cnBusy = ""; return; }
        fetch("https://api.zeta-ai.io/v1/rooms/" + r, { headers: tries[k] ? { authorization: tries[k] } : {}, credentials: "include" }).then(function (res) {
          if (!res.ok) throw 0;
          return res.json();
        }).then(function (j) {
          var cs = (j && j.plot && j.plot.characters) || [], n = "";
          for (var q = 0; q < cs.length && !n; q++) { var c = cs[q] || {}; n = c.name || c.displayName || c.nickname || ""; }
          if (n) { try { localStorage.setItem("wa-cn:" + r, String(n).slice(0, 40)); } catch (e) {} }
          cnBusy = "";
        }).catch(function () { next(k + 1); });
      })(0);
    }
    fetchCn();
    setInterval(fetchCn, 4000);
    /* 일코 모드(바깥 상단바): 제타 새 화면에선 상단바가 프레임 밖이라 여기서 숨김 — zeta 표시, 제목은 캐릭터 이름으로 */
    var ikTop = D.createElement("style");
    ikTop.id = "wa-ik-top";
    var ikTy = false, ikTyRoom = "";
    function applyIkTop() {
      var on = false, cn = "";
      if (ikTyRoom !== roomId()) { ikTyRoom = roomId(); ikTy = false; }
      try { on = localStorage.getItem("wa-ik") === "on"; cn = localStorage.getItem("wa-cn:" + roomId()) || ""; } catch (e) {}
      var css = "";
      if (on) {
        css = '[data-testid="chat-header-model"]{display:none!important;}[data-testid="chat-header-profile"] img{display:none!important;}';
      }
      /* 일코 모드이거나, 플롯 제목이 빈칸 글자(ㅤ)라 상단바에 아무것도 안 보일 때 → 캐릭터 이름으로 */
      var ts = D.querySelector('[data-testid="chat-header-profile"]>span');
      var blank = !!ts && /^[\s\u3164\u115f\u1160\u200b]*$/.test(ts.textContent || "");
      if ((on || blank) && cn) css += '[data-testid="chat-header-profile"]>span{font-size:0!important;}[data-testid="chat-header-profile"]>span::after{content:' + JSON.stringify(cn) + ';font-size:16px;}';
      /* 일코 모드: 이름 밑에 온라인 / 답 쓰는 동안은 입력 중… (왓츠앱 1:1 채팅처럼) */
      if (on && cn) css += '[data-testid="chat-header-profile"]>span{display:inline-flex!important;flex-direction:column!important;justify-content:center!important;align-items:flex-start!important;line-height:1.25!important;overflow:visible!important;}[data-testid="chat-header-profile"]>span::after{order:1;line-height:1.25;}[data-testid="chat-header-profile"]>span::before{order:2;content:' + JSON.stringify(ikTy ? "입력 중…" : "온라인") + ';font-size:12px;font-weight:400;line-height:1.25;letter-spacing:0;opacity:.62;white-space:nowrap;}';
      if (ikTop.textContent !== css) ikTop.textContent = css;
      if (!ikTop.isConnected) (D.head || D.documentElement).appendChild(ikTop);
      /* 영상통화·전화 아이콘(장식): ≡ 메뉴 바로 왼쪽 */
      var mb = D.querySelector('[data-testid="scene-header"] button[aria-label="Open chat menu"]'), ck = D.getElementById("wa-ikcall-top");
      if (on && mb) {
        if (!ck) {
          ck = D.createElement("span");
          ck.id = "wa-ikcall-top";
          ck.setAttribute("aria-hidden", "true");
          ck.style.cssText = "display:inline-flex;align-items:center;gap:18px;margin-right:16px;pointer-events:none;flex:0 0 auto;";
          ck.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 10.5l5-3v9l-5-3z"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
        }
        ck.style.color = getComputedStyle(mb).color;
        if (ck.nextElementSibling !== mb) mb.parentNode.insertBefore(ck, mb);
      } else if (ck) ck.remove();
    }
    applyIkTop();
    setInterval(applyIkTop, 1500);
    function stateMsg() {
      var b = bgState();
      return { __wa: "state", pick: localStorage.getItem("wa-theme-pick") || "classic", last: localStorage.getItem("wa-theme-last"), fs: +localStorage.getItem("wa-fs") || 0, nb: localStorage.getItem("wa-nb") || "yellow", nm: localStorage.getItem("wa-nm") || "on", pf: localStorage.getItem("wa-pf") || "off", ik: localStorage.getItem("wa-ik") || "off", td: localStorage.getItem("wa-td") || "off", ft: localStorage.getItem("wa-ft") || "pretendard", pp: localStorage.getItem("wa-pick-pos") || "", pn: localStorage.getItem("wa-panel-pos") || "", ph: localStorage.getItem("wa-pick-hide") || "off", ext: localStorage.getItem("wa-ext") || "", cn: (roomId() && localStorage.getItem("wa-cn:" + roomId())) || "", bg: b.bg, bgFrom: b.bgFrom, bgOk: true };
    }
    window.addEventListener("message", function (e) {
      if (e.origin !== "https://frame.pingpong.ai" || !e.data || !e.data.__wa) return;
      try {
        if (e.data.__wa === "bg") {
          var key = e.data.scope === "all" ? "wa-bg-all" : "wa-bg-room:" + roomId(), saved = true;
          if (e.data.scope !== "all" && !roomId()) saved = false;
          else if (e.data.data) { try { localStorage.setItem(key, e.data.data); localStorage.setItem(key.replace("wa-bg-", "wa-bgp-"), e.data.p || ""); } catch (qe) { saved = false; } }
          else { localStorage.removeItem(key); localStorage.removeItem(key.replace("wa-bg-", "wa-bgp-")); }
          var m = stateMsg(); m.bgOk = saved;
          e.source.postMessage(m, "https://frame.pingpong.ai");
          return;
        }
        if (e.data.__wa === "set") {
          if (e.data.pick) localStorage.setItem("wa-theme-pick", e.data.pick);
          if (e.data.last) localStorage.setItem("wa-theme-last", e.data.last);
          if (e.data.fs) localStorage.setItem("wa-fs", String(e.data.fs));
          if (e.data.nb) localStorage.setItem("wa-nb", e.data.nb);
          if (e.data.nm) localStorage.setItem("wa-nm", e.data.nm);
          if (e.data.pf) localStorage.setItem("wa-pf", e.data.pf);
          if (e.data.ik) { localStorage.setItem("wa-ik", e.data.ik); applyIkTop(); }
          if (e.data.td) localStorage.setItem("wa-td", e.data.td);
          if (e.data.ty) { ikTy = e.data.ty === "1"; applyIkTop(); }
          if (e.data.ft) localStorage.setItem("wa-ft", e.data.ft);
          if (e.data.pp) localStorage.setItem("wa-pick-pos", e.data.pp);
          if (e.data.pn) localStorage.setItem("wa-panel-pos", e.data.pn);
          if (e.data.ph) localStorage.setItem("wa-pick-hide", e.data.ph);
          if (e.data.ext) localStorage.setItem("wa-ext", e.data.ext);
        }
        e.source.postMessage(stateMsg(), "https://frame.pingpong.ai");
      } catch (err) {}
    });
    // 채팅방 밖(플롯 만들기·대화 프로필 편집 등)에도 같은 테마 색을 입힘. 랜덤이면 마지막으로 뽑힌 테마를 씀
    var pv = D.createElement("style");
    pv.id = "wa-page-vars";
    var pc = D.createElement("style");
    pc.id = "wa-page";
    var P = 'html.wa-page:not(.wa-room) ';
    pc.textContent =
      P + ',' + P + 'body{background-color:var(--wa-bg)!important;background-image:none!important;color:var(--wa-tx)!important;}' +
      'html.wa-room body,html.wa-room body *:not(iframe):not(iframe *){color:var(--wa-tx)!important;-webkit-text-fill-color:var(--wa-tx)!important;}' +
      // 채팅방 오른쪽 위 ≡ 메뉴(서랍)·팝업은 제타가 어둡게 칠함 → 글자가 안 보여서 테마 밝은 바탕으로 칠함
      'html.wa-room :is([role="dialog"],[role="alertdialog"]):not(iframe *),html.wa-room :is([role="dialog"],[role="alertdialog"]) :is([class~="bg-gray-sub1"],[class~="bg-gray-sub2"],[class~="bg-gray-main"]){background-color:var(--wa-btn)!important;}' +
      'html.wa-room :is([role="dialog"],[role="alertdialog"]){border-color:rgba(0,0,0,.08)!important;}' +
      // 크리에이터·검색 화면의 플롯 카드: 그림 위에 얹힌 제목이 진한 글씨로 바뀌어 안 보이던 것 → 카드는 원래처럼 어둡게, 제목은 흰 글씨
      'html.wa-page:not(.wa-room) [class*="group/item"][class~="bg-gray-sub1"]:not(#wa_x){background-color:#232326!important;}' +
      'html.wa-page:not(.wa-room) [class*="group/item"] [class~="-mt-10"]:not(#wa_x),html.wa-page:not(.wa-room) [class*="group/item"] [class~="-mt-10"] *:not(#wa_x){color:#fff!important;-webkit-text-fill-color:#fff!important;}' +
      'html.wa-page:not(.wa-room) [class*="group/item"] [class~="-mt-10"] :is([class*="caption"],[class*="text-gray"],[class*="text-white/"]):not(#wa_x):not(#wa_y){color:rgba(255,255,255,.72)!important;-webkit-text-fill-color:rgba(255,255,255,.72)!important;}' +
      'html.wa-room :is([class~="bg-gray-sub1"],[class~="bg-gray-sub2"]):not(#wa_x){background-color:var(--wa-btn)!important;}' +
      // 대화 프로필 편집 등: 입력칸이 누르면 까맣게 변하고, 보라 버튼 글자가 진하게 칠해져 안 보이던 것
      'html.wa-room :is(textarea,input:not([type]),input[type="text"],input[type="search"]):not(#wa_x):not(#wa_y),html.wa-room :is(textarea,input:not([type]),input[type="text"],input[type="search"]):not(#wa_x):not(#wa_y):focus{background-color:var(--wa-btn)!important;background-image:none!important;border-color:rgba(0,0,0,.15)!important;scrollbar-color:rgba(0,0,0,.25) transparent!important;}' +
      'html.wa-room :is(textarea,input)::placeholder{color:rgba(0,0,0,.4)!important;-webkit-text-fill-color:rgba(0,0,0,.4)!important;}' +
      'html.wa-room button[class*="bg-primary"]:not(:disabled):not(#wa_x),html.wa-room button[class*="bg-primary"]:not(:disabled):not(#wa_x) *{color:#fff!important;-webkit-text-fill-color:#fff!important;}' +
      'html.wa-room button[class*="bg-primary"]:disabled:not(#wa_x){background-color:rgba(0,0,0,.08)!important;}' +
      'html.wa-room button[class*="bg-primary"]:disabled:not(#wa_x),html.wa-room button[class*="bg-primary"]:disabled:not(#wa_x) *{color:rgba(0,0,0,.35)!important;-webkit-text-fill-color:rgba(0,0,0,.35)!important;}' +
      'html.wa-room :is([role="dialog"],[role="alertdialog"]) :is([class~="border-t"],[class~="border-b"],hr){border-color:rgba(0,0,0,.08)!important;}' +
      // 겹쳐 뜨는 화면(설정집 편집 등)은 바탕이 불투명해야 뒤 화면이 안 비침 → 투명 대신 테마 바탕색으로 칠함
      P + ':is([class~="bg-gray-main"],[class~="bg-black"],[class*=" bg-[#1"],[class^="bg-[#1"],[class*=" bg-gray-main/"],[class^="bg-gray-main/"]){background-color:var(--wa-bg)!important;}' +
      P + ':is([class~="bg-black/40"],[class~="bg-black/50"],[class~="bg-black/60"],[class~="bg-black/70"],[class~="bg-black/80"],[class~="bg-black/90"]){background-color:rgba(0,0,0,.35)!important;}' +
      P + ':is([class*="bg-black/"]):not(:is([class~="bg-black/40"],[class~="bg-black/50"],[class~="bg-black/60"],[class~="bg-black/70"],[class~="bg-black/80"],[class~="bg-black/90"])){background-color:transparent!important;}' +
      P + ':is([class*="bg-gray-sub"],[class*="bg-gray-9"],[class*="bg-gray-8"],[class*="bg-gray-7"],[class*="bg-[#2"]){background-color:var(--wa-cb)!important;}' +
      'header,[class*="sticky"][class*="top-0"],[class*="fixed"][class*="top-0"]{background-color:var(--wa-hb)!important;color:var(--wa-tx)!important;}' +
      'header *,[class*="sticky"][class*="top-0"] *,[class*="fixed"][class*="top-0"] *{color:var(--wa-tx)!important;-webkit-text-fill-color:var(--wa-tx)!important;}' +
      // 플롯 소개 화면: 스크롤하면 윗줄 안에 제타가 까는 까만 판(인라인 배경) → 투명하게 해서 테마 윗줄 색이 보이게
      P + 'header>div[class~="absolute"][style*="background-color"]:not(#wa_x){background-color:transparent!important;}' +
      P + '[class*="bg-white/"]:not([class*=":bg-white/"]):not(.pointer-events-none){background-color:var(--wa-btn)!important;}' +
      P + '[class*="bg-white/"] :is(input,textarea){background-color:transparent!important;}' +
      P + ':is(input,textarea,select):not([class*="bg-white/"] *){background-color:var(--wa-btn)!important;}' +
      P + ':is(input,textarea,select){color:var(--wa-tx)!important;-webkit-text-fill-color:var(--wa-tx)!important;border-color:var(--wa-line)!important;caret-color:var(--wa-gr)!important;}' +
      P + ':is(input,textarea)::placeholder{color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
      '[class*="text-white"]{color:var(--wa-tx)!important;-webkit-text-fill-color:var(--wa-tx)!important;}' +
      ':is([class*="text-white/"],[class*="text-gray"]){color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
      P + ':is([class*="border-white"],[class*="border-gray"],[class*="divide-white"]){border-color:var(--wa-line)!important;}' +
      P + '[class*="bg-primary"]{background-color:var(--wa-gr)!important;}' +
      P + '[class*="bg-primary"],' + P + '[class*="bg-primary"] *{color:#fff!important;-webkit-text-fill-color:#fff!important;}' +
      P + '[class*="text-primary"]{color:var(--wa-gr)!important;}' +
      P + '[role="dialog"],' + P + '[role="menu"]{background-color:var(--wa-cb)!important;color:var(--wa-tx)!important;}' +
      P + '*{scrollbar-width:thin;scrollbar-color:var(--wa-sub) transparent;}' +
      P + '::-webkit-scrollbar{width:6px!important;height:6px!important;background:transparent!important;}' +
      P + '::-webkit-scrollbar-track{background:transparent!important;}' +
      P + '::-webkit-scrollbar-thumb{background:var(--wa-sub)!important;border-radius:999px!important;}';
    function pageTheme() {
      var p = "random", l = null;
      try { p = localStorage.getItem("wa-theme-pick") || "classic"; l = localStorage.getItem("wa-theme-last"); } catch (e) {}
      var k = p === "random" ? (THEMES[l] ? l : "classic") : (THEMES[p] ? p : "classic");
      var t = THEMES[k], css = ":root{";
      ["bg","hb","pn","gr","tx","sub","ub","cb","btn","nb","nt","tick","em","chip","line"].forEach(function (x) { css += "--wa-" + x + ":" + t[x] + ";"; }); css += "--wa-tickimg:" + WA_TICK(t.tick) + ";";
      css += '--wa-doodle:url("data:image/svg+xml,' + encodeURIComponent(DOODLE.replace("stroke='#CDBFA3'", "stroke='" + t.dd + "'").replace("opacity='.6'", "opacity='" + (/^#[0-2]/.test(t.bg) ? ".9" : ".6") + "'")) + '");';
      css += "color-scheme:" + (/^#[0-2]/.test(t.bg) ? "dark" : "light") + ";}";
      if (pv.textContent !== css) pv.textContent = css;
    }
    pageTheme();
    window.addEventListener("message", function (e) {
      if (e.origin === "https://frame.pingpong.ai" && e.data && e.data.__wa === "set") pageTheme();
    });
    window.addEventListener("storage", pageTheme);
    setInterval(function () {
      var h = D.head || D.documentElement;
      if (!ts.isConnected) h.appendChild(ts);
      if (!pv.isConnected) h.appendChild(pv);
      if (!pc.isConnected) h.appendChild(pc);
      // 채팅방 프레임만 셈 (제타가 다른 화면에도 숨겨 둔 예열용 프레임 warm.html 은 제외)
      var room = Array.prototype.some.call(D.querySelectorAll('iframe[src*="frame.pingpong.ai"]'), function (f) {
        return !/warm\.html/.test(f.src) && getComputedStyle(f).display !== "none";
      });
      D.documentElement.classList.toggle("wa-room", room);
      D.documentElement.classList.toggle("wa-page", !room);
      if (room) { try { var hh = D.querySelector("header"), fr = D.querySelector('iframe[src*="frame.pingpong.ai/"][src*="/index"]'); if (hh && fr) { var el = hh; while (el.parentElement && !el.parentElement.contains(fr)) el = el.parentElement; if (el !== D.body && el.style.getPropertyValue("z-index") !== "2147480001") el.style.setProperty("z-index", "2147480001", "important"); } } catch (err) {} } /* 2026-12-08 2차 업데이트(프레임 v2): ≡ 메뉴 서랍·팝업이 펼친 프레임 뒤에 깔려 안 눌림 → 열려 있는 동안만 프레임 위로 올림 */
      if (!window.__waLiftDlg) {
        window.__waLiftDlg = function () { try { var fr2 = D.querySelector('iframe[src*="frame.pingpong.ai/"][src*="/index"]'); if (fr2) D.querySelectorAll('[role="dialog"],[role="alertdialog"]').forEach(function (dg) { if (dg.contains(fr2)) return; var e2 = dg; while (e2.parentElement && e2.parentElement !== D.body && !e2.parentElement.contains(fr2)) e2 = e2.parentElement; if (e2.style.getPropertyValue("z-index") !== "2147480002") e2.style.setProperty("z-index", "2147480002", "important"); }); } catch (err) {} };
        D.addEventListener("click", function () { [30, 120, 300].forEach(function (t) { setTimeout(window.__waLiftDlg, t); }); }, true);
      }
      if (room) window.__waLiftDlg(); /* 2026-12-08 제타 업데이트: 제목줄이 프레임 밖으로 나와서 펼친 프레임에 가려짐 → 위로 올림 */
      if (room && roomId() !== window.__waLastRoom) {
        window.__waLastRoom = roomId();
        D.querySelectorAll('iframe[src*="frame.pingpong.ai/"][src*="/index"]').forEach(function (f) { try { f.contentWindow.postMessage(stateMsg(), "https://frame.pingpong.ai"); } catch (err) {} });
      }
    }, 500);
    return;
  }
  if (window.__waOn) return;
  window.__waOn = 1;

  /* 프레임 안: 제타가 지운 이름표를 다시 붙임 (테마 선택자가 걸리게) */
  function tag(el, name) {
    if (el && el.nodeType === 1 && el.getAttribute("data-sentry-component") !== name) el.setAttribute("data-sentry-component", name);
  }
  function up(el, n) {
    while (el && n-- > 0) el = el.parentElement;
    return el;
  }
  function retag() {
    var root = D.getElementById("zeta");
    if (root) tag(root.firstElementChild, "ChatRoomReadyView");
    D.querySelectorAll("header").forEach(function (h) { tag(h, "Header"); });
    D.querySelectorAll(".message-context-menu-trigger").forEach(function (b) {
      var c = String(b.className);
      if (/bg-bubble-user|bg-gray-sub1|bg-gray-sub3|bg-white(\s|$)|bg-\[rgba\(62,62,65|bg-\[#DED6FF\]/.test(c)) { /* 제타 말풍선 테마(기본·오레오·타로)마다 색 클래스가 다름 */
        tag(b, "ChatBubbleContainer");
        var row = up(b, 3);
        if (row) {
          tag(row, /self-end|bg-bubble-user|bg-gray-sub3|bg-\[rgba\(62,62,65|bg-\[#DED6FF\]/.test(c) ? "RightTextContent" : "LeftTextContent");
          tag(row.parentElement, "BodyView");
        }
      } else if (/bg-gray-main/.test(c) && /rounded-12/.test(c)) {
        tag(b.parentElement, "NarratorBubble");
        tag(up(b, 2), "BodyView");
      }
    });
    /* 상태창: 제타가 이름표를 없애서 바탕만 투명해지고 글씨는 흰색으로 남던 것 (말풍선이 아닌 my-3 어두운 칸) */
    D.querySelectorAll('div[class~="my-3"][class~="rounded-12"][class~="bg-gray-main"]').forEach(function (b) {
      if (!b.classList.contains("message-context-menu-trigger") && !b.closest('[data-sentry-component="NarratorBubble"],[role="dialog"]')) tag(b, "InfoBoxContentView");
    });
    /* 맨 위 안내("답변은 모두 AI가…"·"첫 장면 없이 시작"): 그림 위가 아니라 배경 위에 바로 뜰 때만 진한 글씨로 */
    D.querySelectorAll('[data-testid^="chat-intro-skip"]').forEach(function (b) {
      var it = b.closest('div[style*="translate3d"]'), box = b.parentElement;
      if (!it || !box) return;
      if (it.querySelector("img")) box.removeAttribute("data-wa-guide");
      else if (!box.hasAttribute("data-wa-guide")) box.setAttribute("data-wa-guide", "1");
    });
    var dock = D.querySelector('[data-testid="chat-bottom-dock"]');
    if (dock) {
      /* 메시지 수정 중엔 ChatComposer 표시를 떼서, 제타킷 등이 수정창을 입력창으로 착각하지 않게 */
      dock.setAttribute("data-wa-dock", "1");
      var editing = [].some.call(dock.querySelectorAll("textarea"), function (t) { return !t.closest('[data-testid="composer-input-box"]'); });
      if (editing) { if (dock.getAttribute("data-sentry-component") === "ChatComposer") dock.removeAttribute("data-sentry-component"); }
      else tag(dock, "ChatComposer");
    }
    var edit = D.querySelector('button[aria-label="Edit message"]');
    if (edit && edit.parentElement) tag(edit.parentElement.parentElement, "LastMessageControlBar");
    /* 메시지 수정 칸: 입력창·팝업이 아닌 textarea → 버튼(X·*·체크)까지 감싸는 상자에 표시 */
    D.querySelectorAll("textarea").forEach(function (ta) {
      if (ta.closest('[data-testid="composer-input-box"],[role="dialog"],#wa-pick-panel,#chat2img-codex-root')) return;
      if (!D.querySelector('[role="log"]')) return; /* 채팅방 화면에서만 */
      var p = ta.parentElement, k = 0;
      while (p && k++ < 6 && p.querySelectorAll("button").length < 2) p = p.parentElement;
      if (p && !p.hasAttribute("data-wa-edit")) p.setAttribute("data-wa-edit", "1");
    });
    /* 대화 삭제 화면 하단 버튼: 글자가 배경에 묻혀서 테마색 알약으로 (button이 아니어도 잡음) */
    try {
      var xr = D.evaluate("//text()[contains(normalize-space(.),'대화 삭제') or contains(.,'대화삭제')]", D.body, null, 7, null);
      for (var xi = 0; xi < xr.snapshotLength; xi++) {
        var b = xr.snapshotItem(xi).parentElement;
        if (!b || b.closest('header,[data-wa-del],[data-sentry-component="Header"],[data-sentry-component="ChatRoomHeader"]')) continue;
        var r = b.getBoundingClientRect();
        if (!r.height || r.top < innerHeight * 0.6) continue; /* 화면 아래쪽 버튼만 */
        (b.closest('button,[role="button"]') || b).setAttribute("data-wa-del", "1");
      }
    } catch (e) {}
  }
  var lay = D.createElement("style");
  lay.id = "wa-frame-layout";
  lay.textContent =
    '#zeta header,#zeta [role="log"],#zeta [data-testid="chat-bottom-dock"]{max-width:480px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important;}#zeta [role="log"]{left:0!important;right:0!important;}#zeta div:has(>header){background-color:transparent!important;background-image:none!important;}';

  function start() {
  (D.head || D.documentElement).appendChild(lay);
  retag();
  var rq = 0;
  new MutationObserver(function () {
    if (rq) return;
    rq = 1;
    requestAnimationFrame(function () { rq = 0; try { retag(); } catch (e) {} });
  }).observe(D.documentElement, { childList: true, subtree: true });

  var BG = "var(--wa-bg)",
    HB = "var(--wa-hb)",
    PN = "var(--wa-pn)",
    GR = "var(--wa-gr)",
    TX = "var(--wa-tx)",
    SUB = "var(--wa-sub)",
    UB = "var(--wa-ub)",
    CB = "var(--wa-cb)";
  var HDRS =
    '[data-sentry-component="Header"],[data-sentry-component="ChatRoomHeader"],[data-sentry-source-file="ChatRoomHeader.tsx"]';
  var BUB = '[data-sentry-component="ChatBubbleContainer"]';
  var UBS =
    BUB + ':is([class*="bg-bubble-user"],[class*="bg-gray-sub3"],[class*="rgba(62,62,65"],[class*="#DED6FF"],.self-end[class*="rounded-l-xl"])';
  var CBS =
    BUB +
    ':is([class*="bg-gray-sub1"],.self-start[class*="bg-white"],.self-start[class*="bg-gray"])';
  var CPS =
    ':is([data-sentry-component="ChatComposer"],[data-wa-dock]),[data-sentry-component="ChatInput"],[data-sentry-component="ChatRoomInputArea"],[data-sentry-component="ChatRoomInputLeftArea"]';
  var TXTS =
    BUB +
    ',[data-sentry-component="NarratorBubble"],[data-sentry-component="InfoBoxContentView"],button[data-sentry-element="LogRawButton"]';

  var KEYS = Object.keys(THEMES), PICK = "classic", LAST = null, GOT = false;
  try { PICK = sessionStorage.getItem("wa-theme-pick") || "classic"; } catch (e) {}
  function picked() { return PICK; }
  function tell(msg) {
    msg.__wa = msg.__wa || "set";
    try { window.parent.postMessage(msg, "*"); } catch (e) {}
  }
  function resolve(p) {
    if (p !== "random") return THEMES[p] ? p : "classic";
    var pool = KEYS.filter(function (k) { return k !== LAST; });
    var k = pool[Math.floor(Math.random() * pool.length)];
    LAST = k;
    tell({ __wa: "set", last: k });
    return k;
  }
  function choose(p) {
    PICK = p;
    try { sessionStorage.setItem("wa-theme-pick", p); } catch (e) {}
    tell({ __wa: "set", pick: p });
  }
  var cur = "classic";
  try { cur = sessionStorage.getItem("wa-theme-cur") || (PICK === "random" ? "classic" : resolve(PICK)); } catch (e) {}
  if (!THEMES[cur]) cur = "classic";
  window.addEventListener("message", function (e) {
    if (!/(^|\.)zeta-ai\.io$/.test((e.origin || "").replace(/^https:\/\//, "")) || !e.data || e.data.__wa !== "state") return;
    LAST = e.data.last || LAST;
    if (e.data.fs && +e.data.fs !== FS) { FS = +e.data.fs; applyFs(); }
    if (e.data.nb && e.data.nb !== NB) { NB = e.data.nb; applyNb(); }
    if (e.data.nm && e.data.nm !== NM) { NM = e.data.nm; applyNb(); }
    if (e.data.pf && e.data.pf !== PF) { PF = e.data.pf; applyNb(); }
    if (e.data.ik && e.data.ik !== IK) { IK = e.data.ik; applyNb(); }
    if (e.data.td && e.data.td !== TD) { TD = e.data.td; try { sessionStorage.setItem("wa-td", TD); } catch (er) {} if (window.__waTd) window.__waTd(); }
    if (e.data.ft && e.data.ft !== FT && FONTS[e.data.ft]) { FT = e.data.ft; applyFt(); }
    if (e.data.pp && e.data.pp !== PP) { PP = e.data.pp; if (window.__waPlace) window.__waPlace(); }
    if (e.data.pn && e.data.pn !== PNL) { PNL = e.data.pn; }
    if (typeof e.data.cn === "string" && e.data.cn && !/^제타$/.test(e.data.cn)) CN = e.data.cn;
    if (e.data.ext) { try { var ex1 = JSON.parse(e.data.ext); if (JSON.stringify(ex1) !== JSON.stringify(EXT)) { EXT = Object.assign({ lh: "normal", bw: "normal", uc: "" }, ex1); applyExt(); } } catch (er) {} }
    if (e.data.ph && e.data.ph !== PH) { PH = e.data.ph; if (window.__waPlace) window.__waPlace(); }
    if ("bg" in e.data) { BG_IMG = e.data.bg || ""; BG_FROM = e.data.bgFrom || ""; try { BG_P = Object.assign({ x: 50, y: 50, s: 100, d: 28, w: 0, h: 0 }, e.data.bgp ? JSON.parse(e.data.bgp) : {}); } catch (er) {} applyBg(); BG_ERR = e.data.bgOk === false ? "저장 공간이 꽉 찼어요. 다른 방 사진을 지우고 다시 넣어 주세요." : ""; if (window.__waDraw) window.__waDraw(); }
    if (GOT) return;
    GOT = true;
    var p = e.data.pick || "classic";
    var had = null;
    try { had = sessionStorage.getItem("wa-theme-cur"); } catch (err) {}
    if (p !== PICK || !had || p === "random") {
      PICK = p;
      try { sessionStorage.setItem("wa-theme-pick", p); } catch (err) {}
      applyTheme(resolve(p));
    }
  });
  tell({ __wa: "get" });
  /* 바깥 페이지 제목(캐릭터 이름)이 늦게 바뀌는 경우가 있어서 몇 번 더 물어봄 */
  [2000, 5000, 10000].forEach(function (ms) { setTimeout(function () { tell({ __wa: "get" }); }, ms); });
  var FS = 16;
  var FS0 = window.innerWidth <= 600 ? 14 : 16;
  FS = FS0;
  try { FS = +sessionStorage.getItem("wa-fs") || FS0; } catch (e) {}
  var fsv = document.createElement("style");
  fsv.id = "wa-fs-var";
  /* 입력창·수정 칸도 글자 크기를 따라감. 아이폰·아이패드 사파리는 16px보다 작은 입력칸을 누르면 화면을 확대해서 16px 밑으로는 안 줄임 */
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function applyFs() {
    FS = Math.max(12, Math.min(22, FS));
    var FI = IOS ? Math.max(16, FS) : FS;
    fsv.textContent = ":root{--wa-fs:" + FS + "px;--wa-fi:" + FI + "px;}" + (FI > 16 ? 'html body [data-wa-dock] textarea{line-height:1.35!important;}' : ""); /* 제타 입력칸 줄 높이는 16px 기준이라 크게 하면 줄이 붙음 */
    if (!fsv.isConnected) document.head.appendChild(fsv);
    try { sessionStorage.setItem("wa-fs", FS); } catch (e) {}
  }
  applyFs();
  /* 글씨체: [이름, 폰트 CSS 주소, 폰트 이름, 추천 크기(PC)] — 폰은 추천 크기에서 1px 작게 */
  var FONTS = {
    pretendard: ["프리텐다드", "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css", "Pretendard", 16],
    suit: ["SUIT", "https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/static/woff2/SUIT.css", "SUIT", 16],
    wanted: ["원티드 산스", "https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css", "Wanted Sans Variable", 16],
    nsneo: ["나눔스퀘어 네오", "", "WA NanumSquareNeo", 15],
    gowun: ["고운돋움", "https://cdn.jsdelivr.net/npm/@fontsource/gowun-dodum/index.css", "Gowun Dodum", 17],
    gowunb: ["고운바탕", "https://cdn.jsdelivr.net/npm/@fontsource/gowun-batang/index.css", "Gowun Batang", 17],
    nsround: ["나눔스퀘어라운드", "https://cdn.jsdelivr.net/gh/innks/NanumSquareRound@master/nanumsquareround.min.css", "NanumSquareRound", 15],
    ssair: ["써라운드 에어", "https://cdn.jsdelivr.net/gh/fonts-archive/Cafe24SsurroundAir/Cafe24SsurroundAir.css", "Cafe24 Ssurround Air", 15],
    ss: ["써라운드", "https://cdn.jsdelivr.net/gh/fonts-archive/Cafe24Ssurround/Cafe24Ssurround.css", "Cafe24 Ssurround", 15],
    jua: ["주아체", "https://cdn.jsdelivr.net/npm/@fontsource/jua/index.css", "Jua", 17]
  };
  var FT = "pretendard", PP = "", PNL = "", PH = "off", CN = "";
  /* 줄 간격·말풍선 너비·내 말풍선 색 */
  var EXT = { lh: "normal", bw: "normal", uc: "" };
  var UCS = [["", "테마 기본"], ["#D9FDD3", "연두"], ["#FFD9E5", "핑크"], ["#D3E9FB", "하늘"], ["#FFF1A8", "레몬"], ["#E2D9FA", "라벤더"], ["#FFDCCF", "피치"]];
  try { var ex0 = JSON.parse(sessionStorage.getItem("wa-ext") || "null"); if (ex0) EXT = Object.assign(EXT, ex0); } catch (e) {}
  var exv = document.createElement("style");
  exv.id = "wa-ext";
  function applyExt() {
    var c = "";
    if (EXT.lh === "narrow") c += "html body " + BUB + " *{line-height:1.36!important;}";
    if (EXT.lh === "wide") c += "html body " + BUB + " *{line-height:1.8!important;}";
    if (EXT.bw === "narrow") c += "html body " + UBS + "{max-width:76%!important;}html body " + CBS + "{max-width:80%!important;}";
    if (EXT.bw === "wide") c += "html body " + UBS + "{max-width:94%!important;}html body " + CBS + "{max-width:96%!important;}";
    if (EXT.uc) c += "html body " + UBS + "{--wa-ub:" + EXT.uc + ";--wa-tx:#111B21;--wa-sub:#5B6770;--wa-em:#3B4A54;background-color:" + EXT.uc + "!important;}html body " + UBS + " *{color:#111B21!important;-webkit-text-fill-color:#111B21!important;}html body " + UBS + " em,html body " + UBS + " em *{color:#3B4A54!important;-webkit-text-fill-color:#3B4A54!important;}";
    exv.textContent = c;
    if (!exv.isConnected) document.head.appendChild(exv);
    try { sessionStorage.setItem("wa-ext", JSON.stringify(EXT)); } catch (e) {}
  }
  try { PP = sessionStorage.getItem("wa-pick-pos") || ""; PNL = sessionStorage.getItem("wa-panel-pos") || ""; PH = sessionStorage.getItem("wa-pick-hide") || "off"; } catch (e) {}
  try { FT = sessionStorage.getItem("wa-ft") || "pretendard"; } catch (e) {}
  if (!FONTS[FT]) FT = "pretendard";
  var ftv = document.createElement("style");
  ftv.id = "wa-ft-var";
  /* 나눔스퀘어 네오 원본 CSS는 보통 굵기가 300, 굵게가 500이라 그대로 쓰면 본문이 전부 굵게 나옴 → 400/700에 다시 연결 */
  var NEO = "https://cdn.jsdelivr.net/gh/eunchurn/NanumSquareNeo@0.0.6/woff2/NanumSquareNeoTTF-";
  var NEO_CSS = '@font-face{font-family:"WA NanumSquareNeo";font-weight:400;font-display:swap;src:url(' + NEO + 'bRg.woff2) format("woff2");}' +
    '@font-face{font-family:"WA NanumSquareNeo";font-weight:700;font-display:swap;src:url(' + NEO + 'cBd.woff2) format("woff2");}' +
    '@font-face{font-family:"WA NanumSquareNeo";font-weight:800;font-display:swap;src:url(' + NEO + 'dEb.woff2) format("woff2");}';
  function loadFont(k) {
    var id = "wa-font-" + k;
    if (document.getElementById(id)) return;
    if (!FONTS[k][1]) {
      var st = document.createElement("style");
      st.id = id; st.textContent = k === "nsneo" ? NEO_CSS : "";
      document.head.appendChild(st);
      return;
    }
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = FONTS[k][1]; l.id = id;
    document.head.appendChild(l);
  }
  function applyFt() {
    if (!FONTS[FT]) FT = "pretendard";
    loadFont(FT);
    ftv.textContent = ":root{--wa-ff:\"" + FONTS[FT][2] + "\";}";
    if (!ftv.isConnected) document.head.appendChild(ftv);
    try { sessionStorage.setItem("wa-ft", FT); } catch (e) {}
  }
  applyFt();
  applyExt();
  /* 내레이션 칸: 노랑(기본) / 투명 */
  var NB = "yellow", NM = "on", PF = "off", IK = "off", TD = "off";
  try { TD = sessionStorage.getItem("wa-td") || "off"; } catch (e) {}
  try { NB = sessionStorage.getItem("wa-nb") || "yellow"; NM = sessionStorage.getItem("wa-nm") || "on"; PF = sessionStorage.getItem("wa-pf") || "off"; IK = sessionStorage.getItem("wa-ik") || "off"; } catch (e) {}
  var nbv = document.createElement("style");
  nbv.id = "wa-nb";
  var IK_AV = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#DFE5E7"/><circle cx="20" cy="15.5" r="7" fill="#fff"/><path d="M6.5 34.5c2.5-6 7.5-9 13.5-9s11 3 13.5 9A19.9 19.9 0 0 1 20 40a19.9 19.9 0 0 1-13.5-5.5z" fill="#fff"/></svg>');
  function applyNb() {
    nbv.textContent = NB === "clear"
      ? 'html body [data-sentry-component="NarratorBubble"]>div,html body [data-sentry-component="InfoBoxContentView"]{background:transparent!important;background-color:transparent!important;box-shadow:none!important;}html body [data-sentry-component="NarratorBubble"] *,html body [data-sentry-component="InfoBoxContentView"] *{color:var(--wa-em)!important;-webkit-text-fill-color:var(--wa-em)!important;}'
      : "";
    if (NM === "off") nbv.textContent += '[data-wa-name]::before{content:none!important;display:none!important;}';
    nbv.textContent += PF === "on"
      ? '[data-wa-av="me"]{display:block!important;order:9!important;flex:0 0 32px!important;width:32px!important;height:32px!important;margin:2px 8px 0 0!important;align-self:flex-start!important;}[data-wa-av="me"] img{width:32px!important;height:32px!important;border-radius:50%!important;object-fit:cover!important;display:block!important;}[data-wa-row]:has(>[data-wa-av="me"]){display:flex!important;flex-direction:row!important;justify-content:flex-end!important;align-items:flex-start!important;}[data-wa-row]:has(>[data-wa-av="me"]) ' + UBS + '{margin-right:6px!important;}[data-wa-av="1"]{display:block!important;flex:0 0 32px!important;width:32px!important;height:32px!important;margin:2px 0 0 8px!important;align-self:flex-start!important;}[data-wa-av="1"] img{width:32px!important;height:32px!important;border-radius:50%!important;object-fit:cover!important;display:block!important;}[data-wa-row]:has(>[data-wa-av="1"]){display:flex!important;flex-direction:row!important;align-items:flex-start!important;}[data-wa-row]:has(>[data-wa-av="1"]) ' + CBS + '{margin-left:6px!important;}'
      : '[data-wa-av]{display:none!important;}';
    // 일코 모드: 제타 티 나는 것(zeta 표시·스냅샷·무료 추천답변 버튼·헤더 프사) 숨김
    /* 일코 모드: 상단바 플롯 제목 대신 캐릭터 이름 */
    if (IK === "on") nbv.textContent += '[data-wa-avatar-name],[data-wa-ikhide]{visibility:hidden!important;}' +
      '#wa-iktitle{position:absolute;z-index:30;display:flex;flex-direction:column;justify-content:center;background:var(--wa-hb);pointer-events:none;overflow:hidden;}#wa-iktitle b{font-size:16px;font-weight:700;letter-spacing:-0.3px;line-height:1.25;color:var(--wa-tx);-webkit-text-fill-color:var(--wa-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}#wa-iktitle span{font-size:12px;font-weight:400;line-height:1.25;color:var(--wa-sub);-webkit-text-fill-color:var(--wa-sub);}' +
      '[data-wa-avatar-img]{content:url("' + IK_AV + '")!important;display:block!important;}' +
      '[data-wa-name]::before{content:none!important;display:none!important;}[data-wa-av]{display:none!important;}' +
      '#wa-pick{left:auto!important;right:0!important;width:16px!important;height:44px!important;border-radius:12px 0 0 12px!important;font-size:0!important;line-height:0!important;opacity:.75!important;transform:none!important;animation:none!important;box-shadow:-1px 1px 4px rgba(0,0,0,.18)!important;}#wa-pick::after{content:\"\";display:block;width:3px;height:18px;margin:auto;border-radius:2px;background:var(--wa-sub);}' +
      '#wa-ikcall{position:absolute;display:flex;align-items:center;gap:18px;color:var(--wa-tx);pointer-events:none;z-index:2;}';
    if (IK === "on") nbv.textContent += '[data-testid="chat-header-model"],[data-wa-snap],button[aria-label="Suggested replies"],' + HDRS.split(",").map(function (h) { return h + " img:not([data-wa-avatar-img])"; }).join(",") + '{display:none!important;}';
    if (!nbv.isConnected) document.head.appendChild(nbv);
    try { sessionStorage.setItem("wa-ik", IK); sessionStorage.setItem("wa-nb", NB); sessionStorage.setItem("wa-nm", NM); sessionStorage.setItem("wa-pf", PF); } catch (e) {}
  }
  applyNb();
  var mnv = document.createElement("style");
  mnv.id = "wa-menu-dots";
  mnv.textContent = '[data-wa-menu]>*{display:none!important;}[data-wa-menu]::after{content:"";display:block;width:4px;height:4px;margin:auto;border-radius:50%;background:currentColor;box-shadow:0 -7px 0 currentColor,0 7px 0 currentColor;color:var(--wa-tx);}[data-wa-menu]{display:flex!important;align-items:center;justify-content:center;}';
  (document.head || document.documentElement).appendChild(mnv);
  /* 배경 사진 */
  var BG_IMG = "", BG_FROM = "", BG_ERR = "", BG_P = { x: 50, y: 50, s: 100, d: 28, w: 0, h: 0 };
  var bgv = document.createElement("style");
  bgv.id = "wa-bgimg";
  /* 화면(가로 W, 세로 H)을 꽉 채우는 크기에 확대 비율을 곱함 */
  function bgSize(P, W, H) {
    if (!P.w || !P.h) return P.s === 100 ? "cover" : P.s + "% auto";
    var k = Math.max(W / P.w, H / P.h) * P.s / 100;
    return Math.round(P.w * k) + "px " + Math.round(P.h * k) + "px";
  }
  function bgCss(img, P, W, H) {
    var veil = "color-mix(in srgb,var(--wa-bg) " + P.d + "%,transparent)";
    return "background-image:linear-gradient(" + veil + "," + veil + '),url("' + img + '")!important;background-size:auto,' + bgSize(P, W, H) + "!important;background-position:0 0," + P.x + "% " + P.y + "%!important;background-repeat:no-repeat!important;";
  }
  function applyBg() {
    bgv.textContent = BG_IMG ? "html:root,html:root body{" + bgCss(BG_IMG, BG_P, window.innerWidth, window.innerHeight) + "background-attachment:fixed!important;}" : "";
    if (!bgv.isConnected) document.head.appendChild(bgv);
  }
  applyBg();
  window.addEventListener("resize", function () { if (BG_IMG) applyBg(); });
  /* 사진 고른 뒤 미리보기: 끌어서 위치, 크기·흐리기 조절, 설정/취소 */
  function bgPreview(data, w, h, scope) {
    var P = { x: 50, y: 50, s: 100, d: 28, w: w, h: h };
    var o = document.createElement("div");
    o.id = "wa-bgpv";
    var W = window.innerWidth, H = window.innerHeight, bw = Math.min(260, W * 0.72), bh = bw * H / W;
    if (bh > H * 0.55) { bh = H * 0.55; bw = bh * W / H; }
    o.innerHTML = '<div class="wa-pvc"><div class="wa-pvt">배경 미리보기 · ' + (scope === "all" ? "모든 방" : "이 방") + '</div><div class="wa-pvb" style="width:' + bw + "px;height:" + bh + 'px"><i></i><b class="l">대화 미리보기</b><b class="r">이렇게 보여요</b><em>사진을 끌어서 위치를 맞추세요</em></div>' +
      '<label>크기<input type="range" min="100" max="250" value="100" data-k="s"></label><label>흐리기<input type="range" min="0" max="70" value="28" data-k="d"></label>' +
      '<div class="wa-pvg"><button type="button" data-a="no">취소</button><button type="button" data-a="ok">배경으로 설정</button></div></div>';
    var box = o.querySelector(".wa-pvb");
    function paint() { box.style.cssText += ";" + bgCss(data, P, bw, bh); }
    paint();
    var dg = null;
    box.addEventListener("pointerdown", function (e) { dg = { x: e.clientX, y: e.clientY, ox: P.x, oy: P.y }; box.setPointerCapture && box.setPointerCapture(e.pointerId); e.preventDefault(); });
    box.addEventListener("pointermove", function (e) {
      if (!dg) return;
      var sz = bgSize(P, bw, bh).split(" "), iw = parseFloat(sz[0]) || bw, ih = parseFloat(sz[1]) || bh;
      var ex = Math.max(1, iw - bw), ey = Math.max(1, ih - bh);
      P.x = Math.max(0, Math.min(100, dg.ox - (e.clientX - dg.x) / ex * 100));
      P.y = Math.max(0, Math.min(100, dg.oy - (e.clientY - dg.y) / ey * 100));
      paint();
    });
    box.addEventListener("pointerup", function () { dg = null; });
    o.addEventListener("input", function (e) { var k = e.target.getAttribute("data-k"); if (k) { P[k] = +e.target.value; paint(); } });
    o.addEventListener("click", function (e) {
      var a = e.target.closest("button[data-a]");
      if (!a) return;
      if (a.getAttribute("data-a") === "ok") {
        P.x = Math.round(P.x); P.y = Math.round(P.y);
        BG_IMG = data; BG_FROM = scope; BG_P = P; applyBg();
        try { window.parent.postMessage({ __wa: "bg", scope: scope, data: data, p: JSON.stringify(P) }, "*"); } catch (er) {}
      }
      o.remove();
    });
    document.body.appendChild(o);
  }
  function pickBg(scope) {
    var inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "image/*";
    inp.style.display = "none";
    inp.onchange = function () {
      var file = inp.files && inp.files[0];
      inp.remove();
      if (!file) return;
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var mx = 1280, sc = Math.min(1, mx / Math.max(img.width, img.height));
        var cv = document.createElement("canvas");
        cv.width = Math.round(img.width * sc);
        cv.height = Math.round(img.height * sc);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var data = cv.toDataURL("image/jpeg", 0.78);
        bgPreview(data, cv.width, cv.height, scope);
      };
      img.onerror = function () { URL.revokeObjectURL(url); };
      img.src = url;
    };
    document.body.appendChild(inp);
    inp.click();
  }
  var tv = document.createElement("style");
  tv.id = "wa-theme-vars";
  function applyTheme(k) {
    cur = k;
    try { sessionStorage.setItem("wa-theme-cur", k); } catch (e) {}
    var t = THEMES[k], css = ":root{";
    ["bg","hb","pn","gr","tx","sub","ub","cb","btn","nb","nt","tick","em","chip","line"].forEach(function (x) { css += "--wa-" + x + ":" + t[x] + ";"; }); css += "--wa-tickimg:" + WA_TICK(t.tick) + ";";
    (/^#[0-2]/.test(t.bg)
      ? ["#53BDEB","#FF8A80","#B39DFF","#FFB74D","#64D8B4","#F48FB1","#81D4FA","#E6EE9C","#FFAB91","#9FA8DA"]
      : ["#1F8A56","#C2185B","#6A4FC8","#D35400","#0277BD","#AD1457","#00897B","#8E24AA","#B23A16","#3949AB"]).forEach(function (c, i) { css += "--wa-n" + i + ":" + c + ";"; });
    css += '--wa-doodle:url("data:image/svg+xml,' + encodeURIComponent(DOODLE.replace("stroke='#CDBFA3'", "stroke='" + t.dd + "'").replace("opacity='.6'", "opacity='" + (/^#[0-2]/.test(t.bg) ? ".9" : ".6") + "'")) + '");color-scheme:' + (/^#[0-2]/.test(t.bg) ? "dark" : "light") + ";}";
    tv.textContent = css;
    if (!tv.isConnected) document.head.appendChild(tv);
  }
  applyTheme(cur);

  /* 테마 고르는 버튼 (채팅방 오른쪽 아래, 입력창 위) */
  function picker() {
    if (document.getElementById("wa-pick")) return;
    var b = document.createElement("button");
    b.id = "wa-pick";
    b.type = "button";
    b.title = "왓츠앱 테마 고르기";
    b.textContent = "🌿";
    /* 드래그로 위치 옮기기 (놓은 위치는 기억) */
    function clampXY(x, y, w, h) { return { x: Math.max(0, Math.min(window.innerWidth - w, x)), y: Math.max(0, Math.min(window.innerHeight - h, y)) }; }
    function place() {
      try {
        var sp = PP ? JSON.parse(PP) : null;
        if (sp && typeof sp.x === "number" && typeof sp.y === "number") {
          var c = clampXY(sp.x, sp.y, 32, 32);
          b.style.left = c.x + "px"; b.style.top = c.y + "px"; b.style.right = "auto"; b.style.bottom = "auto";
        }
      } catch (e) {}
      b.classList.toggle("wa-hid", PH === "on");
    }
    window.__waPlace = place;
    place();
    var dragMoved = false, dragOff = null;
    b.addEventListener("pointerdown", function (e) {
      var r = b.getBoundingClientRect();
      dragOff = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY };
      dragMoved = false;
      b.setPointerCapture && b.setPointerCapture(e.pointerId);
    });
    b.addEventListener("pointermove", function (e) {
      if (!dragOff) return;
      if (!dragMoved && Math.abs(e.clientX - dragOff.sx) + Math.abs(e.clientY - dragOff.sy) < 5) return;
      dragMoved = true;
      var x = Math.max(0, Math.min(window.innerWidth - 32, e.clientX - dragOff.dx));
      var y = Math.max(0, Math.min(window.innerHeight - 32, e.clientY - dragOff.dy));
      b.style.left = x + "px"; b.style.top = y + "px"; b.style.right = "auto"; b.style.bottom = "auto";
    });
    b.addEventListener("pointerup", function () {
      if (dragMoved) {
        PP = JSON.stringify({ x: parseInt(b.style.left, 10), y: parseInt(b.style.top, 10) });
        try { sessionStorage.setItem("wa-pick-pos", PP); } catch (e) {}
        tell({ __wa: "set", pp: PP });
      }
      dragOff = null;
    });
    b.addEventListener("click", function (e) {
      if (dragMoved) { e.stopImmediatePropagation(); e.preventDefault(); dragMoved = false; }
    }, true);
    var panel = document.createElement("div");
    panel.id = "wa-pick-panel";
    window.__waDraw = function () { if (panel.classList.contains("open")) draw(); };
    function fitPanel(reset) {
      /* 아이폰 사파리: 100vh 가 실제 보이는 화면보다 커서 창 윗부분(제목·탭)이 화면 위로 잘리던 것 → 보이는 높이 기준으로 맞춤 */
      try {
        var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        panel.style.maxHeight = Math.max(200, vh - 24) + "px";
        var r = panel.getBoundingClientRect();
        if (r.top < 8 || r.bottom > vh - 4) {
          var t = Math.max(8, Math.min(r.top, vh - r.height - 8));
          panel.style.top = t + "px"; panel.style.bottom = "auto";
        }
        if (reset) panel.scrollTop = 0;
      } catch (e) {}
    }
    window.addEventListener("resize", function () { if (panel.classList.contains("open")) fitPanel(); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { if (panel.classList.contains("open")) fitPanel(); });
    function placePanel() {
      try {
        var q = PNL ? JSON.parse(PNL) : null;
        if (!q || typeof q.x !== "number") { panel.style.left = ""; panel.style.top = ""; panel.style.right = ""; panel.style.bottom = ""; return; }
        var r = panel.getBoundingClientRect(), c = clampXY(q.x, q.y, r.width || 264, Math.min(r.height || 300, window.innerHeight));
        panel.style.left = c.x + "px"; panel.style.top = c.y + "px"; panel.style.right = "auto"; panel.style.bottom = "auto";
      } catch (e) {}
    }
    var pDrag = null;
    panel.addEventListener("pointerdown", function (e) {
      if (!e.target.closest(".wa-pt")) return;
      var r = panel.getBoundingClientRect();
      pDrag = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
      panel.setPointerCapture && panel.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    panel.addEventListener("pointermove", function (e) {
      if (!pDrag) return;
      var c = clampXY(e.clientX - pDrag.dx, e.clientY - pDrag.dy, pDrag.w, Math.min(pDrag.h, 60));
      panel.style.left = c.x + "px"; panel.style.top = c.y + "px"; panel.style.right = "auto"; panel.style.bottom = "auto";
    });
    panel.addEventListener("pointerup", function () {
      if (!pDrag) return;
      pDrag = null;
      PNL = JSON.stringify({ x: parseInt(panel.style.left, 10), y: parseInt(panel.style.top, 10) });
      try { sessionStorage.setItem("wa-panel-pos", PNL); } catch (e) {}
      tell({ __wa: "set", pn: PNL });
    });
    var TAB = 0;
    function seg(label, attr, opts, curv) {
      var r = '<div class="wa-fsr"><span>' + label + '</span>';
      opts.forEach(function (o) { r += '<button type="button" ' + attr + '="' + o[0] + '" class="' + (curv === o[0] ? "on" : "") + '">' + o[1] + "</button>"; });
      return r + "</div>";
    }
    function draw() { draw0(); if (panel.classList.contains("open")) setTimeout(function () { fitPanel(false); }, 0); }
    function draw0() {
      var p = picked(), h = '<div class="wa-pt" title="잡고 끌면 창이 움직여요">테마 고르기<span>⠿ 끌어서 이동</span></div>';
      h += '<div class="wa-tabs">' + ["테마", "글씨", "말풍선"].map(function (n, i) { return '<button type="button" data-tab="' + i + '" class="' + (TAB === i ? "on" : "") + '">' + n + "</button>"; }).join("") + "</div>";
      h += '<div class="wa-tb">';
      /* 테마 */
      h += '<div class="wa-pane' + (TAB === 0 ? " on" : "") + '"><div class="wa-pg">';
      KEYS.forEach(function (k) {
        var t = THEMES[k];
        h += '<button type="button" data-k="' + k + '" class="' + (p === k ? "on" : "") + '"><i style="background:' + t.bg + '"><s style="background:' + t.ub + '"></s><u style="background:' + t.cb + '"></u></i>' + t.n + "</button>";
      });
      h += "</div>";
      h += '<button type="button" data-k="random" class="wa-rnd ' + (p === "random" ? "on" : "") + '">🎲 들어올 때마다 랜덤' + (p === "random" ? " · 지금: " + THEMES[cur].n : "") + "</button>";
      h += '<div class="wa-ftt">배경 사진 넣기</div><div class="wa-bgr"><button type="button" data-bg="room" class="' + (BG_FROM === "room" ? "on" : "") + '">📷 이 방에만</button><button type="button" data-bg="all" class="' + (BG_FROM === "all" ? "on" : "") + '">📷 모든 방에</button><button type="button" data-bg="clear" class="' + (!BG_FROM ? "on" : "") + '">기본으로</button></div>';
      h += '<div class="wa-bgh">' + (BG_FROM === "room" ? "✓ 이 방 배경 사진 적용 중" : BG_FROM === "all" ? "✓ 모든 방 배경 사진 적용 중" : "내 사진을 골라 채팅 배경으로 쓸 수 있어요") + "</div>" + (BG_ERR ? '<div class="wa-bgerr">' + BG_ERR + '</div>' : '');
      h += "</div>";
      /* 글씨 */
      h += '<div class="wa-pane' + (TAB === 1 ? " on" : "") + '"><div class="wa-ftg">';
      Object.keys(FONTS).forEach(function (k) {
        loadFont(k);
        h += '<button type="button" data-ft="' + k + '" class="' + (FT === k ? "on" : "") + '" style="font-family:\'' + FONTS[k][2] + '\',sans-serif!important">' + FONTS[k][0] + "</button>";
      });
      h += "</div>";
      h += '<div class="wa-fsr"><span>글자 크기</span><button type="button" data-fs="-1" aria-label="글자 작게">A−</button><b>' + FS + '</b><button type="button" data-fs="1" aria-label="글자 크게">A+</button></div>';
      h += seg("줄 간격", "data-lh", [["narrow", "좁게"], ["normal", "보통"], ["wide", "넓게"]], EXT.lh);
      h += "</div>";
      /* 말풍선 */
      h += '<div class="wa-pane' + (TAB === 2 ? " on" : "") + '">';
      h += seg("말풍선 너비", "data-bw", [["narrow", "좁게"], ["normal", "보통"], ["wide", "넓게"]], EXT.bw);
      h += '<div class="wa-fsr"><span>내 말풍선 색</span><span class="wa-sw">';
      UCS.forEach(function (c) { h += '<button type="button" data-uc="' + c[0] + '" title="' + c[1] + '" class="' + (EXT.uc === c[0] ? "on" : "") + '" style="background:' + (c[0] || "var(--wa-ub)") + '!important">' + (c[0] ? "" : "기본") + "</button>"; });
      h += "</span></div>";
      h += '<div class="wa-fsr"><span>내레이션 칸</span><button type="button" data-nb="yellow" class="' + (NB !== "clear" ? "on" : "") + '">노랑</button><button type="button" data-nb="clear" class="' + (NB === "clear" ? "on" : "") + '">투명</button></div>';
      h += '<div class="wa-fsr"><span>이름 표시</span><button type="button" data-nm="on" class="' + (NM !== "off" ? "on" : "") + '">켬</button><button type="button" data-nm="off" class="' + (NM === "off" ? "on" : "") + '">끔</button></div>';
      h += '<div class="wa-fsr"><span>프사 표시</span><button type="button" data-pf="on" class="' + (PF === "on" ? "on" : "") + '">켬</button><button type="button" data-pf="off" class="' + (PF !== "on" ? "on" : "") + '">끔</button></div>';
      h += '<div class="wa-fsr"><span>아이콘</span><button type="button" data-ph="off" class="' + (PH !== "on" ? "on" : "") + '">보통</button><button type="button" data-ph="on" class="' + (PH === "on" ? "on" : "") + '">숨기기</button></div>';
      h += '<div class="wa-bgh">숨기면 화면 오른쪽 끝에 작은 손잡이로 남아요. 손잡이를 누르면 이 창이 열려요.' + (IK === "on" ? " (일코 모드에서는 자동으로 손잡이가 돼요)" : "") + "</div>";
      h += '<div class="wa-fsr"><span>일코 모드</span><button type="button" data-ik="on" class="' + (IK === "on" ? "on" : "") + '">켬</button><button type="button" data-ik="off" class="' + (IK !== "on" ? "on" : "") + '">끔</button></div>';
      h += '<div class="wa-fsr"><span>입력 중 점 표시</span><button type="button" data-td="on" class="' + (TD === "on" ? "on" : "") + '">켬</button><button type="button" data-td="off" class="' + (TD !== "on" ? "on" : "") + '">끔</button></div>';
      h += '<div class="wa-bgh">캐릭터가 답을 쓰는 동안 글자 대신 ●●●만 보이고, 말풍선을 하나 다 쓸 때마다 떠요. 점을 톡 누르면 쓰는 중인 글이 보이고, 다시 누르면 점으로 돌아가요.</div>';
      h += "</div></div>";
      panel.innerHTML = h;
    }
    panel.addEventListener("click", function (e) {
      var bgb = e.target.closest("button[data-bg]");
      if (bgb) {
        var sc = bgb.getAttribute("data-bg");
        if (sc === "clear") {
          if (!BG_FROM) return;
          try { window.parent.postMessage({ __wa: "bg", scope: BG_FROM === "all" ? "all" : "room", data: null }, "*"); } catch (er) {}
        } else pickBg(sc);
        return;
      }
      var tb = e.target.closest("button[data-tab]");
      if (tb) { TAB = +tb.getAttribute("data-tab"); draw(); return; }
      var xb = e.target.closest("button[data-lh],button[data-bw],button[data-uc]");
      if (xb) {
        if (xb.hasAttribute("data-lh")) EXT.lh = xb.getAttribute("data-lh");
        if (xb.hasAttribute("data-bw")) EXT.bw = xb.getAttribute("data-bw");
        if (xb.hasAttribute("data-uc")) EXT.uc = xb.getAttribute("data-uc");
        applyExt();
        tell({ __wa: "set", ext: JSON.stringify(EXT) });
        draw();
        return;
      }
      var phb = e.target.closest("button[data-ph]");
      if (phb) {
        PH = phb.getAttribute("data-ph");
        try { sessionStorage.setItem("wa-pick-hide", PH); } catch (er) {}
        place();
        tell({ __wa: "set", ph: PH });
        draw();
        return;
      }
      var ftb = e.target.closest("button[data-ft]");
      if (ftb) {
        FT = ftb.getAttribute("data-ft");
        applyFt();
        FS = FONTS[FT][3] - (window.innerWidth <= 600 ? 1 : 0);
        applyFs();
        tell({ __wa: "set", ft: FT, fs: FS });
        draw();
        return;
      }
      var ikb = e.target.closest("button[data-ik]");
      if (ikb) {
        IK = ikb.getAttribute("data-ik");
        applyNb();
        tell({ __wa: "set", ik: IK });
        /* 일코 모드를 켜면 입력 중 점 표시도 같이 켬(따로 끌 수 있음). 끌 때는 그대로 둠 */
        if (IK === "on" && TD !== "on") { TD = "on"; try { sessionStorage.setItem("wa-td", TD); } catch (er) {} tell({ __wa: "set", td: TD }); if (window.__waTd) window.__waTd(); }
        draw();
        return;
      }
      var tdb = e.target.closest("button[data-td]");
      if (tdb) {
        TD = tdb.getAttribute("data-td");
        try { sessionStorage.setItem("wa-td", TD); } catch (er) {}
        tell({ __wa: "set", td: TD });
        if (window.__waTd) window.__waTd();
        draw();
        return;
      }
      var pfb = e.target.closest("button[data-pf]");
      if (pfb) {
        PF = pfb.getAttribute("data-pf");
        applyNb();
        tell({ __wa: "set", pf: PF });
        draw();
        return;
      }
      var nmb = e.target.closest("button[data-nm]");
      if (nmb) {
        NM = nmb.getAttribute("data-nm");
        applyNb();
        tell({ __wa: "set", nm: NM });
        draw();
        return;
      }
      var nbb = e.target.closest("button[data-nb]");
      if (nbb) {
        NB = nbb.getAttribute("data-nb");
        applyNb();
        tell({ __wa: "set", nb: NB });
        draw();
        return;
      }
      var f = e.target.closest("button[data-fs]");
      if (f) {
        FS += +f.getAttribute("data-fs");
        applyFs();
        tell({ __wa: "set", fs: FS });
        draw();
        return;
      }
      var x = e.target.closest("button[data-k]");
      if (!x) return;
      var k = x.getAttribute("data-k");
      choose(k);
      applyTheme(resolve(k));
      paint();
      draw();
    });
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!panel.classList.contains("open")) TAB = 0;
      draw();
      panel.classList.toggle("open");
      if (panel.classList.contains("open")) { placePanel(); fitPanel(true); }
    });
    document.addEventListener("click", function (e) {
      var path = e.composedPath ? e.composedPath() : [];
      if (path.indexOf(panel) < 0 && path.indexOf(b) < 0) panel.classList.remove("open");
    });
    document.body.appendChild(b);
    document.body.appendChild(panel);
  }
  var PICKCSS =
    '#wa-pick{position:fixed;z-index:2147483000;right:calc(50vw - 240px - 50px);bottom:18px;width:32px;height:32px;border-radius:50%;border:0;background:var(--wa-btn);box-shadow:0 1px 3px rgba(0,0,0,.18);font-size:16px;line-height:32px;text-align:center;cursor:pointer;padding:0;}#wa-pick:hover{filter:brightness(.96);}' +
    '@keyframes waPickBob{0%,100%{transform:translateY(0) rotate(0deg);}50%{transform:translateY(-4px) rotate(8deg);}}' +
    '#wa-pick{animation:waPickBob 2.4s ease-in-out infinite;}' +
    '@media (prefers-reduced-motion:reduce){#wa-pick{animation:none;}}' +
    '#wa-pick-panel{position:fixed;z-index:2147483001;right:calc(50vw - 240px - 54px);bottom:64px;width:264px;background:var(--wa-cb)!important;color:var(--wa-tx);border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.22);padding:14px;display:none;font-family:Pretendard,-apple-system,sans-serif;max-height:calc(100vh - 90px);max-height:calc(100dvh - 24px);overflow-y:auto;-webkit-overflow-scrolling:touch;}' +
    '#wa-pick-panel.open{display:block;}' +
    '#wa-pick-panel .wa-pt{font-weight:700;font-size:14px;margin:0 2px 10px;color:var(--wa-tx);cursor:move;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;justify-content:space-between;align-items:center;}' +
    '#wa-pick-panel .wa-pt span{font-weight:400;font-size:11px;color:var(--wa-sub);}' +
    '#wa-pick.wa-hid{left:auto!important;right:0!important;width:16px!important;height:44px!important;border-radius:12px 0 0 12px!important;font-size:0!important;line-height:0!important;opacity:.75!important;transform:none!important;animation:none!important;box-shadow:-1px 1px 4px rgba(0,0,0,.18)!important;}#wa-pick.wa-hid::after{content:\"\";display:block;width:3px;height:18px;margin:auto;border-radius:2px;background:var(--wa-sub);}#wa-pick.wa-hid:hover{opacity:1!important;}' +
    '#wa-pick{touch-action:none;}' +
    '#wa-pick-panel .wa-pg{display:grid;grid-template-columns:repeat(5,1fr);gap:8px 6px;}' +
    '#wa-pick-panel button{border:0;background:none;padding:0;cursor:pointer;font:500 11px Pretendard,sans-serif;color:var(--wa-sub);display:flex;flex-direction:column;align-items:center;gap:4px;}' +
    '#wa-pick-panel button i{display:block;width:40px;height:40px;border-radius:12px;position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);}' +
    '#wa-pick-panel button i s{position:absolute;right:5px;top:8px;width:22px;height:9px;border-radius:5px;}' +
    '#wa-pick-panel button i u{position:absolute;left:5px;bottom:8px;width:24px;height:9px;border-radius:5px;}' +
    '#wa-pick-panel button.on i{box-shadow:0 0 0 2px var(--wa-gr);}' +
    '#wa-pick-panel button.on{color:var(--wa-tx);font-weight:700;}' +
    '#wa-pick-panel .wa-rnd{margin-top:12px;width:100%;flex-direction:row;justify-content:center;padding:9px;border-radius:999px;background:var(--wa-chip)!important;font-size:13px;color:var(--wa-tx);}' +
    '#wa-pick-panel .wa-rnd.on{box-shadow:0 0 0 2px var(--wa-gr);font-weight:700;}' +
    '@media(max-width:600px){#wa-pick{bottom:132px;right:10px;}#wa-pick-panel{right:10px;bottom:176px;}}';
  var fl = document.createElement("link");
  fl.rel = "stylesheet";
  fl.href =
    "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css";
  fl.id = "wa-final-font";
  if (!document.getElementById("wa-final-font")) document.head.appendChild(fl);
  var s = document.createElement("style");
  s.id = "wa-final-style";
  s.textContent =
    'html,body{background-color:' +
    BG +
    "!important;background-image:var(--wa-doodle)!important;background-size:520px 520px!important;background-position:0 0!important;background-repeat:repeat!important;background-attachment:fixed!important;color:" +
    TX +
    '!important;}body *{font-family:var(--wa-ff,Pretendard),Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif!important;}:is(' +
    TXTS +
    "),:is(" +
    TXTS +
    ') *{word-break:keep-all!important;overflow-wrap:break-word!important;letter-spacing:-0.2px!important;}main,section,form,aside,nav{background:transparent!important;background-color:transparent!important;}div:not([class*="bg-"]){background-color:transparent!important;}[class*="bg-gray-main"],[data-sentry-component="ChatRoom"],[data-sentry-component="ChatRoomMain"],[data-sentry-component="ChatRoomViewContainer"],[data-sentry-component="ChatRoomReadyView"],[data-sentry-component="WebviewChatRoom"]{background:transparent!important;background-color:transparent!important;}[data-sentry-component="Header"],[data-sentry-component="ChatRoomHeader"],[data-sentry-source-file="ChatRoomHeader.tsx"],body header,body [class*="sticky"][class*="top-0"],body [class*="fixed"][class*="top-0"]{background:' +
    HB +
    "!important;background-color:" +
    HB +
    '!important;background-image:none!important;border:0!important;box-shadow:0 .5px 0 rgba(0,0,0,.08)!important;}[data-sentry-component="Header"] *,[data-sentry-component="ChatRoomHeader"] *,[data-sentry-source-file="ChatRoomHeader.tsx"] *,body header *,body [class*="sticky"][class*="top-0"] *,body [class*="fixed"][class*="top-0"] *{color:' +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    '!important;letter-spacing:-0.3px!important;}[data-sentry-component="Header"] h1,[data-sentry-component="Header"] p,[data-sentry-component="Header"] span{font-weight:700!important;}[data-wa-avatar]{display:none!important;}[data-wa-avatar-img]{position:absolute!important;transform:none!important;width:40px!important;height:40px!important;min-width:40px!important;min-height:40px!important;border-radius:50%!important;object-fit:cover!important;display:block!important;z-index:20!important;box-shadow:0 1px 4px rgba(0,0,0,.14)!important;pointer-events:none!important;}[data-wa-avatar-name]{display:inline-block!important;margin-left:0!important;padding-left:0!important;position:relative!important;z-index:21!important;}[data-sentry-component="Header"] button,[data-sentry-component="ChatRoomHeader"] button,[data-sentry-component="Header"] a,[data-sentry-component="ChatRoomHeader"] a{background:transparent!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;}[data-wa-back]{visibility:visible!important;opacity:1!important;pointer-events:auto!important;position:relative!important;z-index:30!important;background:transparent!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;}[data-wa-ib]{background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border-radius:999px!important;box-shadow:0 1px 4px rgba(0,0,0,.12)!important;}[data-testid="chat-header-model"]{background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border:0!important;border-radius:999px!important;box-shadow:0 1px 4px rgba(0,0,0,.12)!important;}[data-testid="chat-header-model"] *{background:transparent!important;}[data-testid="chat-header-model"] img{filter:brightness(0)!important;}[data-testid="message-phone-model"]{background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border:0!important;border-radius:999px!important;box-shadow:0 1px 4px rgba(0,0,0,.12)!important;}[data-testid="message-phone-model"] *{background:transparent!important;}[data-testid="message-phone-model"] img{filter:brightness(0)!important;}[data-testid="chat-header-model"] svg [fill]:not([fill="none"]){fill:' +
    TX +
    '!important;}[data-testid="chat-header-model"] svg [stroke]:not([stroke="none"]){stroke:' +
    TX +
    "!important;}[data-wa-row]{max-width:none!important;width:100%!important;margin-left:0!important;margin-right:0!important;padding-left:0!important;padding-right:0!important;gap:0!important;}" +
    BUB +
    "{padding:10px 14px 8px!important;border:0!important;background-image:none!important;box-shadow:0 1px 1.5px rgba(0,0,0,.10)!important;width:fit-content!important;}" +
    UBS +
    "{background:" +
    UB +
    "!important;border-radius:18px 18px 4px 18px!important;margin-left:auto!important;margin-right:10px!important;align-self:flex-end!important;max-width:82%!important;}" +
    CBS +
    "{background:" +
    CB +
    "!important;border-radius:18px 18px 18px 4px!important;margin-right:auto!important;margin-left:10px!important;align-self:flex-start!important;max-width:88%!important;}" +
    UBS +
    "[data-wa-time]{position:relative!important;}" +
    BUB +
    "[data-wa-time]::after{content:none!important;display:none!important;}" +
    UBS +
    '[data-wa-time]::before{content:none!important;display:none!important;}' +
    BUB +
    " *," +
    BUB +
    ' [data-sentry-component="LeftTextContent"],' +
    BUB +
    ' [data-sentry-component="LeftTextContent"] *,' +
    BUB +
    ' [data-sentry-component="RightTextContent"],' +
    BUB +
    ' [data-sentry-component="RightTextContent"] *{color:' +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    "!important;font-weight:500!important;font-size:var(--wa-fs,16px)!important;line-height:1.5!important;text-shadow:none!important;}" +
    BUB +
    " em," +
    BUB +
    ' em *{color:var(--wa-em)!important;-webkit-text-fill-color:var(--wa-em)!important;}[data-sentry-component="NarratorBubble"]{background:transparent!important;justify-content:center!important;}[data-sentry-component="NarratorBubble"]>div,[data-sentry-component="InfoBoxContentView"]{background:var(--wa-nb)!important;background-image:none!important;border:0!important;border-radius:12px!important;box-shadow:0 1px 1px rgba(0,0,0,.08)!important;padding:8px 14px!important;max-width:92%!important;}[data-sentry-component="NarratorBubble"]>div>svg{display:none!important;}[data-sentry-component="NarratorBubble"]>div div,[data-sentry-component="InfoBoxContentView"] div,[data-sentry-component="InfoBoxContent"]{background:transparent!important;background-color:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important;}[data-sentry-component="InfoBoxContentView"] [data-sentry-component="InfoBoxContent"]:not(:last-child){border-bottom:1px solid rgba(0,0,0,.08)!important;padding-bottom:10px!important;margin-bottom:10px!important;}[data-sentry-component="NarratorBubble"] *,[data-sentry-component="InfoBoxContentView"] *,[data-sentry-component="InfoBoxContent"] *{color:var(--wa-nt)!important;-webkit-text-fill-color:var(--wa-nt)!important;text-shadow:none!important;}:is([data-sentry-component="ChatComposer"],[data-wa-dock]),:is([data-sentry-component="ChatComposer"],[data-wa-dock])>div,[data-sentry-component="ChatInput"],[data-sentry-component="ChatInput"]>div,[data-sentry-component="ChatRoomInputArea"],.zts-chat-input-slot{background:transparent!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;}:is([data-sentry-component="ChatComposer"],[data-wa-dock]) [class*="bg-[rgba("],[data-sentry-component="ChatInput"] [class*="bg-[rgba("]{background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border:1px solid var(--wa-line)!important;border-radius:999px!important;box-shadow:none!important;}:is([data-sentry-component="ChatComposer"],[data-wa-dock]) textarea,[data-sentry-component="ChatInput"] textarea{background:transparent!important;background-color:transparent!important;border:0!important;box-shadow:none!important;color:' +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    "!important;caret-color:" +
    GR +
    '!important;font-size:var(--wa-fi,16px)!important;font-style:normal!important;font-weight:400!important;letter-spacing:-0.2px!important;}:is([data-sentry-component="ChatComposer"],[data-wa-dock]) textarea::placeholder,[data-sentry-component="ChatInput"] textarea::placeholder{color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;opacity:1!important;}:is(' +
    CPS +
    ') button:not([data-testid="chat-send-button"]):not(#wa_x):not(#wa_y){background:transparent!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;}:is(' +
    CPS +
    ') button:not([data-testid="chat-send-button"]) *{color:' +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    '!important;background:transparent!important;}[data-testid="chat-send-button"]{background:' +
    GR +
    "!important;background-color:" +
    GR +
    '!important;border:0!important;border-radius:50%!important;box-shadow:none!important;}[data-testid="chat-send-button"] *{color:#fff!important;-webkit-text-fill-color:#fff!important;fill:#fff!important;stroke:#fff!important;}button:is([class*="rounded-full"],[class*="bg-black"],[class*="bg-gray-7"],[class*="bg-gray-8"],[class*="bg-gray-9"]):not([data-testid="chat-send-button"]):not([data-sentry-component="Header"] *):not([data-sentry-component="ChatRoomHeader"] *):not([data-testid="chat-header-model"]):not(:is(' +
    CPS +
    ') *){background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border:0!important;box-shadow:0 1px 4px rgba(0,0,0,.14)!important;}button:is([class*="rounded-full"],[class*="bg-black"],[class*="bg-gray-7"],[class*="bg-gray-8"],[class*="bg-gray-9"]):not([data-testid="chat-send-button"]):not([data-sentry-component="Header"] *):not([data-sentry-component="ChatRoomHeader"] *):not([data-testid="chat-header-model"]):not(:is(' +
    CPS +
    ") *) *{color:" +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    "!important;background:transparent!important;}[data-wa-dark]{border-color:var(--wa-line)!important;}[data-wa-dark] *{color:" +
    SUB +
    "!important;-webkit-text-fill-color:" +
    SUB +
    '!important;}button[data-sentry-element="LogRawButton"][class*="min-h-[56px]"]{background:var(--wa-btn)!important;border:0!important;border-radius:18px!important;box-shadow:0 1px 1.5px rgba(0,0,0,.10)!important;margin:6px 0!important;}button[data-sentry-element="LogRawButton"][class*="min-h-[56px]"] *{color:' +
    TX +
    "!important;-webkit-text-fill-color:" +
    TX +
    "!important;font-weight:500!important;}html,body,main,section,div{scrollbar-width:thin!important;scrollbar-color:rgba(0,0,0,.25) transparent!important;}::-webkit-scrollbar{width:6px!important;height:6px!important;background:transparent!important;}::-webkit-scrollbar-track{background:transparent!important;}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.25)!important;border-radius:999px!important;}@media(max-width:860px){" +
    UBS +
    "{max-width:85%!important;margin-right:6px!important;}" +
    CBS +
    "{max-width:90%!important;margin-left:6px!important;}}";

  var EXTRA =
    /* 입력창 위 "에피소드 변경" 버튼: 글씨가 버튼에 바로 들어 있어 흐린 회색으로 남던 것 + 둘레 어두운 바탕 */
    '[data-testid="chat-intro-select-open"]:not(#wa_x):not(#wa_y),[data-testid="chat-intro-select-open"]:not(#wa_x):not(#wa_y) *{color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    'div:has(>[data-testid="chat-intro-select-open"]):not(#wa_x){background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border-color:var(--wa-line)!important;}' +
    /* 2026-12-25: 프로필 고르기 카드 — 흰 버튼에 흰 글씨라 '선택'이 안 보이던 것, 밝은 사진 위 이름이 묻히던 것 */
    '[class~="isolate"][class*="snap-center"]:not(#wa_x){background-color:#232326!important;}' +
    /* 카드 버튼은 제타 원래 모습(반투명 + 흰 글씨). 이름 밑 '더보기'는 바탕이 없는 버튼이라, 설명이 짧으면 아예 안 보이는 게 맞음 */
    '[class*="snap-x"]>[class*="snap-center"] button:is([class*="rounded-full"],[class*="bg-gray-7"],[class*="bg-gray-8"],[class*="bg-gray-9"]):not(#wa_x):not(#wa_y){background:rgba(255,255,255,.16)!important;box-shadow:none!important;}' +
    '[class*="snap-x"]>[class*="snap-center"] button:is([class*="rounded-full"],[class*="bg-gray-7"],[class*="bg-gray-8"],[class*="bg-gray-9"]):not(#wa_x):not(#wa_y),[class*="snap-x"]>[class*="snap-center"] button:is([class*="rounded-full"],[class*="bg-gray-7"],[class*="bg-gray-8"],[class*="bg-gray-9"]):not(#wa_x):not(#wa_y) *{color:#fff!important;-webkit-text-fill-color:#fff!important;}' +
    '[class~="isolate"][class*="snap-center"] div[class~="z-[1]"][class~="mt-2"]>button:not(#wa_x):not(#wa_y):not(#wa_z){background:transparent!important;box-shadow:none!important;}' +
    /* 오류 화면 글씨 */
    'div[class~="h-full"][class~="justify-center"]>span[class~="text-center"][class~="body1"][class~="text-white/70"]:not(#wa_x){color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    '[class~="isolate"][class*="snap-center"] div[class~="z-[1]"][class~="gap-1"]:not(#wa_x){padding-top:36px!important;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.6) 40px)!important;}' +
    '[class~="isolate"][class*="snap-center"] div[class~="z-[1]"][class~="mt-2"]:not(#wa_x){margin-top:0!important;padding-top:8px!important;background:rgba(0,0,0,.6)!important;}' +
    /* 카드 아래 넘김 점 */
    '[class~="snap-x"]~* [class~="size-1.5"][class~="rounded-full"]:not(#wa_x),[class~="snap-x"]~[class~="size-1.5"][class~="rounded-full"]:not(#wa_x){background-color:rgba(127,127,127,.4)!important;}' +
    '[class~="snap-x"]~* [class~="size-1.5"][class~="bg-gray-200"]:not(#wa_x):not(#wa_y){background-color:var(--wa-gr)!important;}' +
    /* 프로필 고른 뒤 나오는 '당신은 ○○예요' 줄 */
    'div[class~="h-px"][class~="bg-white/5"]+span[class~="caption1"]:not(#wa_x):not(#wa_y),div[class~="h-px"][class~="bg-white/5"]+span[class~="caption1"]:not(#wa_x):not(#wa_y) *{color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    'div[class~="h-px"][class~="bg-white/5"]:has(+span[class~="caption1"]):not(#wa_x),span[class~="caption1"]+div[class~="h-px"][class~="bg-white/5"]:not(#wa_x){background-color:var(--wa-line)!important;}' +
    /* 맨 위 에피소드 제목(사진 없는 것): 배경 위에 흰 글씨라 안 보이던 것 — 사진 위(px-5)는 흰 글씨 그대로 */
    'div[aria-live="polite"][class~="px-4"][class~="text-center"]>p:not(#wa_x):not(#wa_y){color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    'div[aria-live="polite"][class~="px-4"][class~="text-center"]>p[class~="body2"]:not(#wa_x):not(#wa_y):not(#wa_z){color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    /* 상태창: 좌우 여백을 똑같이 */
    '[data-sentry-component="InfoBoxContentView"][class~="my-3"]{max-width:none!important;}' +
    /* 상태창 글씨: 말풍선과 같은 크기 (캐릭터 이름만 조금 작게) */
    '[data-sentry-component="InfoBoxContentView"] *{font-size:var(--wa-fs,16px)!important;line-height:1.5!important;}' +
    '[data-sentry-component="InfoBoxContentView"] .caption1{font-size:calc(var(--wa-fs,16px) - 2px)!important;}' +
    /* 맨 위 안내 글씨 */
    ':is([data-wa-guide],div[class~="body12"][class*="bg-gray-main/80"][class~="rounded-full"]):not(#wa_x):not(#wa_y),:is([data-wa-guide],div[class~="body12"][class*="bg-gray-main/80"][class~="rounded-full"]):not(#wa_x):not(#wa_y) *{color:var(--wa-em)!important;-webkit-text-fill-color:var(--wa-em)!important;}' +
    /* 입력창: 흰 알약 + 초록 전송 */
    '[data-testid="composer-input-box"]{background:var(--wa-btn)!important;background-color:var(--wa-btn)!important;border:0!important;border-radius:24px!important;box-shadow:0 1px 1px rgba(0,0,0,.08)!important;}' +
    '[data-testid="chat-bottom-dock"] [class*="bg-linear-to-b"]{background:transparent!important;background-image:none!important;}' +
    '[data-testid="composer-input-box"] textarea{color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    '[data-testid="composer-input-box"] button[aria-label="Suggested replies"]{background:var(--wa-chip)!important;border-radius:999px!important;}' +
    '[data-testid="composer-input-box"] button[aria-label="Suggested replies"] *{color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    '[data-testid="composer-input-box"] button[aria-label="Insert asterisk"] *{color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    /* 캐릭터 말풍선에도 시간 */
    BUB + '[data-wa-time]{position:relative!important;}' +
    /* 마지막 답변 아래 줄(스냅샷·수정·리롤) */
    '[data-sentry-component="LastMessageControlBar"] button:has(.caption1){background:var(--wa-btn)!important;border:0!important;box-shadow:0 1px 1px rgba(0,0,0,.10)!important;}' +
    '[data-sentry-component="LastMessageControlBar"] button:has(.caption1) *{color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    '[data-sentry-component="LastMessageControlBar"] button:has(.caption1) .caption1{color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    /* 메시지 수정 칸: 불투명 크림 바탕 + 테마 초록 테두리 (뒤 무늬가 안 비치게) */
    '[data-wa-edit]{background:color-mix(in srgb,var(--wa-btn) 94%,#F3E2B8)!important;background-image:none!important;border:2px solid var(--wa-gr)!important;border-radius:12px!important;}' +
    '[data-wa-edit] textarea{background:transparent!important;color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    ':is(#zeta,html) [data-wa-del]:not(#wa_x):not(#wa_y):not(#wa_z){opacity:1!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0 28px!important;margin-left:auto!important;margin-right:auto!important;width:fit-content!important;min-width:200px!important;background:var(--wa-gr)!important;background-color:var(--wa-gr)!important;border:0!important;border-radius:999px!important;min-height:44px!important;box-shadow:0 1px 2px rgba(0,0,0,.12)!important;}' +
    ':is(#zeta,html) [data-wa-del]:not(#wa_x):not(#wa_y):not(#wa_z),:is(#zeta,html) [data-wa-del]:not(#wa_x):not(#wa_y):not(#wa_z) *{color:#fff!important;-webkit-text-fill-color:#fff!important;}';
  var FSCSS =
    '#wa-pick-panel .wa-fsr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;padding:6px 6px 6px 10px;border-radius:999px;background:var(--wa-chip);font:600 13px Pretendard,sans-serif;color:var(--wa-tx);}' +
    '#wa-pick-panel .wa-tabs{display:flex;gap:4px;background:var(--wa-chip);border-radius:999px;padding:3px;margin:0 0 10px;}' +
    '#wa-pick-panel .wa-tabs button{flex:1;flex-direction:row;justify-content:center;height:28px;border-radius:999px;font:500 13px Pretendard,sans-serif;color:var(--wa-sub);}' +
    '#wa-pick-panel .wa-tabs button.on{background:var(--wa-btn)!important;color:var(--wa-tx);font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,.12);}' +
    '#wa-pick-panel .wa-tb{display:grid;}#wa-pick-panel .wa-pane{grid-area:1/1;visibility:hidden;pointer-events:none;}#wa-pick-panel .wa-pane.on{visibility:visible;pointer-events:auto;}' +
    '#wa-pick-panel .wa-pane>.wa-fsr:first-child,#wa-pick-panel .wa-pane>.wa-ftg:first-child{margin-top:0;}' +
    '#wa-pick-panel .wa-sw{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;}#wa-pick-panel .wa-sw button{min-width:20px!important;width:20px;height:20px!important;padding:0!important;border-radius:50%!important;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);font-size:0!important;}' +
    '#wa-pick-panel .wa-sw button[data-uc=""]{width:auto;min-width:34px!important;border-radius:999px!important;font-size:10px!important;padding:0 6px!important;}' +
    '#wa-pick-panel .wa-sw button.on{box-shadow:0 0 0 2px var(--wa-gr);}' +
    '#wa-bgpv{position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;}' +
    '#wa-bgpv .wa-pvc{background:var(--wa-cb);color:var(--wa-tx);border-radius:18px;padding:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);font:500 13px Pretendard,sans-serif;max-width:92vw;}' +
    '#wa-bgpv .wa-pvt{font-weight:700;font-size:14px;margin-bottom:10px;}' +
    '#wa-bgpv .wa-pvb{position:relative;margin:0 auto;border-radius:12px;overflow:hidden;background-color:var(--wa-bg);cursor:grab;touch-action:none;}' +
    '#wa-bgpv .wa-pvb b{position:absolute;max-width:62%;padding:5px 8px;border-radius:10px;font:500 11px Pretendard,sans-serif;color:#111B21;}' +
    '#wa-bgpv .wa-pvb b.l{top:14%;left:6%;background:var(--wa-cb);color:var(--wa-tx);}#wa-bgpv .wa-pvb b.r{top:30%;right:6%;background:var(--wa-ub);color:var(--wa-tx);}' +
    '#wa-bgpv .wa-pvb em{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:400 10px Pretendard,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);font-style:normal;}' +
    '#wa-bgpv label{display:flex;align-items:center;gap:8px;margin-top:10px;color:var(--wa-sub);}#wa-bgpv label input{flex:1;accent-color:var(--wa-gr);}' +
    '#wa-bgpv .wa-pvg{display:flex;gap:6px;margin-top:12px;}#wa-bgpv .wa-pvg button{flex:1;border:0;border-radius:10px;height:36px;cursor:pointer;font:600 13px Pretendard,sans-serif;background:var(--wa-chip);color:var(--wa-tx);}#wa-bgpv .wa-pvg button[data-a="ok"]{background:var(--wa-gr);color:#fff;}' +
    '#wa-pick-panel .wa-bgr{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:6px;}#wa-pick-panel .wa-bgr button{flex-direction:row;justify-content:center;height:32px;border-radius:10px;background:var(--wa-chip)!important;color:var(--wa-tx);font:600 12px Pretendard,sans-serif;}#wa-pick-panel .wa-bgr button.on{box-shadow:0 0 0 2px var(--wa-gr);}' +
    '#wa-pick-panel .wa-bgh{margin:6px 4px 0;font:400 11px Pretendard,sans-serif;color:var(--wa-sub);}' +
    '#wa-pick-panel .wa-ftt{margin-top:12px;padding:0 4px;font:600 13px Pretendard,sans-serif;color:var(--wa-tx);}' +
    '#wa-pick-panel .wa-ftg{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;}' +
    '#wa-pick-panel .wa-ftg button{flex-direction:row;justify-content:center;height:32px;padding:0 6px;border-radius:10px;background:var(--wa-chip)!important;color:var(--wa-tx);font-size:13px!important;font-weight:400!important;}' +
    '#wa-pick-panel .wa-ftg button.on{box-shadow:0 0 0 2px var(--wa-gr);font-weight:700!important;}' +
    '#wa-pick-panel .wa-fsr span{flex:1;}#wa-pick-panel .wa-fsr b{min-width:22px;text-align:center;font-weight:700;color:var(--wa-tx);}' +
    '#wa-pick-panel .wa-fsr button{flex-direction:row;min-width:32px;height:28px;padding:0 8px;border-radius:999px;background:var(--wa-btn)!important;color:var(--wa-tx);font:700 13px Pretendard,sans-serif;justify-content:center;}' +
    '#wa-pick-panel .wa-fsr button[data-bg].on,#wa-pick-panel .wa-fsr button[data-ik].on,#wa-pick-panel .wa-fsr button[data-td].on,#wa-pick-panel .wa-fsr button[data-pf].on,#wa-pick-panel .wa-fsr button[data-nm].on,#wa-pick-panel .wa-fsr button[data-nb].on,#wa-pick-panel .wa-fsr button[data-ph].on,#wa-pick-panel .wa-fsr button[data-lh].on,#wa-pick-panel .wa-fsr button[data-bw].on{box-shadow:0 0 0 2px var(--wa-gr);}#wa-pick-panel .wa-fsr+.wa-fsr{margin-top:8px;}#wa-pick-panel .wa-bgerr{margin:6px 4px 0;font:500 11px Pretendard,sans-serif;color:#D93025;}' +
    /* 지문(기울임)과 대사 구분 강화: 지문은 회색·얇게·기울임 확실히, 대사는 진하게 */
    BUB + ' em,' + BUB + ' em *{font-style:italic!important;font-synthesis:style!important;font-weight:400!important;color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    '[data-sentry-component="NarratorBubble"] *{font-size:calc(var(--wa-fs,16px) - 1px)!important;}' +
    /* 짧은 말(\"야?\")도 시간·체크가 안 넘치게 최소 폭 확보, 내 말풍선은 체크 자리만큼 시간 오른쪽 여백 */
    CBS + '[data-wa-name]::before{content:attr(data-wa-name);display:block;font-size:calc(var(--wa-fs,16px) - 2px);font-weight:700;font-style:normal;line-height:1.3;margin-bottom:3px;letter-spacing:-.2px;color:var(--wa-n0);-webkit-text-fill-color:var(--wa-n0);}' +
    [0,1,2,3,4,5,6,7,8,9].map(function (i) { return CBS + '[data-wa-nc="' + i + '"]::before{color:var(--wa-n' + i + ');-webkit-text-fill-color:var(--wa-n' + i + ');}'; }).join('') +
    UBS + '{min-width:96px!important;}' + CBS + '{min-width:64px!important;}' +
    BUB + ' [data-wa-tm]{display:block!important;text-align:right!important;font-size:11px!important;line-height:1!important;margin-top:6px!important;color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;font-weight:500!important;font-style:normal!important;letter-spacing:0!important;pointer-events:none!important;user-select:none!important;-webkit-user-select:none!important;}' +
    BUB + ' [data-wa-tm]::before{content:attr(data-t);}' +
    BUB + ' [data-wa-tm] svg{display:inline-block!important;width:15px!important;height:10px!important;margin-left:4px!important;vertical-align:-1px!important;color:#53BDEB!important;}' +
    /* 폰: 말풍선 여백·줄간격을 줄여 원래 앱 크기에 가깝게 */
    /* 아이폰 사파리가 프레임 안 글씨를 멋대로 키우는 것(자동 글자 확대) 막기 */
    'html,body{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important;}' +
    '@media(max-width:600px){' + BUB + '{padding:7px 10px 5px!important;}' + BUB + ' *{line-height:1.42!important;}[data-sentry-component="NarratorBubble"]>div{padding:6px 11px!important;}' + UBS + '{max-width:84%!important;margin-right:6px!important;}' + CBS + '{max-width:90%!important;margin-left:6px!important;}}' +
    /* 상대 말풍선 시간: 왓츠앱처럼 오른쪽 아래 모서리에 바짝 */
    CBS + ' [data-wa-tm]{margin-top:4px!important;}';
  var MORE =
    /* 추천 답변: 한 칸씩 말풍선처럼 나눠 보이게 */
    '[data-testid="bottom-panel-slot"] .swiper-slide>div>[class*="min-h-[56px]"]:not(#wa_s):not(#wa_t):not(#wa_u){background:var(--wa-ub)!important;background-image:none!important;border:0!important;border-radius:18px 4px 18px 18px!important;box-shadow:0 1px 2px rgba(0,0,0,.12)!important;padding:10px 14px!important;}' +
    '[data-testid="bottom-panel-slot"] .swiper-slide>div>[class*="min-h-[56px]"] *{color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    '[data-testid="bottom-panel-slot"] .swiper-slide>div>[class*="min-h-[56px]"] em,[data-testid="bottom-panel-slot"] .swiper-slide>div>[class*="min-h-[56px]"] em *{color:var(--wa-em)!important;-webkit-text-fill-color:var(--wa-em)!important;}' +
    '[data-testid="bottom-panel-slot"] .swiper-slide>div{gap:10px!important;}' +
    /* 채팅방 안 메뉴·창(오른쪽 메뉴 등): 테마 색 + 읽히는 글씨 */
    '[role="dialog"]{background-color:var(--wa-cb)!important;border-color:var(--wa-line)!important;}' +
    /* + 플러그인 창: 안쪽 칸만 흰색으로 떠 보이던 것 → 창 색과 같게 */
    '[data-testid="log-bottom-sheet-wide-body"] [role="dialog"]{background:transparent!important;background-color:transparent!important;}' +
    '[role="dialog"] :is([class*="bg-gray-sub"],[class*="bg-gray-main"],[class*="bg-gray-9"],[class*="bg-gray-8"],[class*="bg-black"]){background-color:var(--wa-pn)!important;}' +
    '[role="dialog"] [class*="bg-white/"]:not([class*=":bg-white/"]):not(.pointer-events-none){background-color:var(--wa-chip)!important;}' +
    '[role="dialog"] :is([class*="text-white"],h1,h2,h3,p,span,div){color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    '[role="dialog"] :is([class*="text-white/"],[class*="text-gray"]){color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}' +
    '[role="dialog"] :is([class*="border-white"],[class*="border-gray"]){border-color:var(--wa-line)!important;}' +
    '[role="dialog"] :is(input,textarea){background-color:var(--wa-btn)!important;color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    /* 2026-12-19: 글자가 버튼 바로 안에 든 회색 버튼(취소·프로필 고르기 등) — 배경만 밝게 바뀌고 글자는 흰색 그대로라 안 보이던 것 */
    'button:is([class~="bg-gray-700"],[class~="bg-gray-800"],[class~="bg-gray-900"],[class~="bg-black"]):not([data-testid="chat-send-button"]):not([data-testid="chat-header-model"]):not([data-wa-del]):not(#wa_x){color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    /* 주 버튼(보내기·이 프로필로 시작 등): 테마 강조색 + 흰 글씨 */
    'button:is([class~="bg-primary-300"],[class~="bg-primary-400"],[class~="bg-primary-500"]):not(:disabled):not([data-testid="chat-send-button"]):not([data-wa-del]):not(#wa_x):not(#wa_y){background:var(--wa-gr)!important;background-color:var(--wa-gr)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:0!important;}' +
    'button:is([class~="bg-primary-300"],[class~="bg-primary-400"],[class~="bg-primary-500"]):not(:disabled):not([data-testid="chat-send-button"]):not([data-wa-del]):not(#wa_x):not(#wa_y) *{color:#fff!important;-webkit-text-fill-color:#fff!important;}' +
    /* 확인 창(피스 사용 확인 등): 어두운 창에 어두운 제목이던 것 → 테마 색 창 */
    'div[class*="bg-black/"]>div[class~="bg-gray-main"][class*="rounded-xl"]:not(#wa_x){background:var(--wa-cb)!important;background-color:var(--wa-cb)!important;border-color:var(--wa-line)!important;}' +
    'div[class*="bg-black/"]>div[class~="bg-gray-main"][class*="rounded-xl"] :is(span,p,h1,h2,h3,div):not(button):not(button *):not(#wa_x){color:' + TX + '!important;-webkit-text-fill-color:' + TX + '!important;}' +
    'div[class*="bg-black/"]>div[class~="bg-gray-main"][class*="rounded-xl"] :is(p,span)[class*="text-gray"]:not(button *):not(#wa_x){color:var(--wa-sub)!important;-webkit-text-fill-color:var(--wa-sub)!important;}';
  /* '>'로 친 인용 대사 옆 작대기: 원래 반투명 흰색이라 밝은 테마에선 안 보였음 → 테마 회색으로 */
  var QUOTE =
    'blockquote{border-left:3px solid var(--wa-sub)!important;border-left-color:var(--wa-sub)!important;padding-left:10px!important;margin-left:0!important;}' +
    '[data-wa-quote]{border-left-color:var(--wa-sub)!important;border-left-style:solid!important;}';
  s.textContent += EXTRA + PICKCSS + MORE + FSCSS + QUOTE;
  document.head.appendChild(s);
  function mark(el, c) {
    if (el.closest && el.closest('[data-testid="phone-peek-panel"]')) return;
    el.style.setProperty("background", c, "important");
    el.style.setProperty("background-color", c, "important");
    el.style.setProperty("background-image", "none", "important");
    el.setAttribute("data-wa-paint", "1");
  }
  function hide(el) {
    if (el.closest && el.closest('[data-testid="phone-peek-panel"]')) return;
    el.style.setProperty("display", "none", "important");
    el.setAttribute("data-wa-hide", "1");
  }
  function dark(el) {
    var cs = getComputedStyle(el).backgroundColor;
    var n = cs.match(/[\d.]+/g);
    if (!n || n.length < 3) return false;
    if (n.length > 3 && parseFloat(n[3]) < 0.5) return false;
    return 0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2] < 70;
  }
  var TK = "__waTimes",
    TM = {};
  try {
    TM = JSON.parse(localStorage.getItem(TK) || "{}");
  } catch (e) {
    TM = {};
  }
  function hsh(t) {
    var h = 0;
    for (var i = 0; i < t.length; i++) {
      h = (h * 31 + t.charCodeAt(i)) | 0;
    }
    return "h" + h;
  }
  function fmt(d) {
    return (
      ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)
    );
  }
  function pick(o, d, seen) {
    if (!o || typeof o !== "object" || d > 2 || seen.indexOf(o) >= 0)
      return null;
    seen.push(o);
    var keys;
    try {
      keys = Object.keys(o);
    } catch (e) {
      return null;
    }
    for (var i = 0; i < keys.length && i < 60; i++) {
      var key = keys[i];
      if (key === "children" || key === "_owner" || key === "ref") continue;
      var val;
      try {
        val = o[key];
      } catch (e) {
        continue;
      }
      if (
        /creat|sent|timestamp|time|date/i.test(key) &&
        (typeof val === "string" || typeof val === "number")
      ) {
        var dt = new Date(
          typeof val === "number" && val < 1e12 ? val * 1000 : val,
        );
        if (!isNaN(dt) && dt.getFullYear() > 2020 && dt.getFullYear() < 2100)
          return dt;
      }
      if (
        val &&
        typeof val === "object" &&
        !val.$$typeof &&
        !(val instanceof Node) &&
        !Array.isArray(val)
      ) {
        var r = pick(val, d + 1, seen);
        if (r) return r;
      }
    }
    return null;
  }
  function fiberTime(b) {
    /* 2026-12-08 제타 업데이트: 말풍선 시간은 위쪽 컴포넌트의 message.messageTime에 있음 */
    try { var k0 = Object.keys(b).find(function (x) { return x.indexOf("__reactFiber$") === 0; }), f0 = k0 && b[k0]; for (var i0 = 0; i0 < 60 && f0; i0++) { var p0 = f0.memoizedProps, mt = p0 && p0.message && p0.message.messageTime; if (mt) { var d0 = new Date(mt); if (!isNaN(d0)) return d0; } f0 = f0.return; } } catch (e0) {}
    var k = Object.keys(b).find(function (x) {
      return (
        x.indexOf("__reactFiber$") === 0 ||
        x.indexOf("__reactInternalInstance$") === 0
      );
    });
    if (!k) return null;
    var f = b[k];
    for (var i = 0; i < 25 && f; i++) {
      var p = f.memoizedProps;
      if (p && typeof p === "object") {
        var v = pick(p, 0, []);
        if (v) return v;
      }
      f = f.return;
    }
    return null;
  }
  var BOOT = {};
  document.querySelectorAll(BUB).forEach(function (b) {
    BOOT[hsh((b.textContent || "").trim().slice(0, 300))] = 1;
  });
  function fixSpaces(b) {
    b.querySelectorAll("em").forEach(function (em) {
      var nx = em.nextSibling, last = em.lastChild;
      while (last && last.nodeType !== 3 && last.lastChild) last = last.lastChild;
      if (nx && nx.nodeType === 3 && /^\s/.test(nx.nodeValue) && last && last.nodeType === 3 && /\s$/.test(last.nodeValue)) last.nodeValue = last.nodeValue.replace(/\s+$/, "");
      if (nx && nx.nodeType === 3 && /^\s{2,}/.test(nx.nodeValue)) nx.nodeValue = nx.nodeValue.replace(/^\s+/, " ");
    });
  }
  function times() {
    var all = document.querySelectorAll(BUB),
      n = all.length,
      dirty = false;
    all.forEach(function (b, idx) {
      var key = hsh((b.textContent || "").trim().slice(0, 300));
      if (!b.hasAttribute("data-wa-time")) {
        var real = null;
        try {
          real = fiberTime(b);
        } catch (e) {}
        if (real) b.setAttribute("data-wa-time", fmt(real));
        else if (TM[key]) b.setAttribute("data-wa-time", TM[key]);
        else if (!BOOT[key] && idx >= n - 2)
          b.setAttribute("data-wa-time", fmt(new Date()));
      }
      try { fixSpaces(b); } catch (e) {}
      var t = b.getAttribute("data-wa-time");
      if (t && TM[key] !== t) {
        TM[key] = t;
        dirty = true;
      }
    });
    /* 시간 못 찾은 말풍선은 바로 다음(없으면 바로 앞) 말풍선 시간을 씀 */
    var arr = Array.prototype.slice.call(all);
    arr.forEach(function (b, i) {
      if (b.hasAttribute("data-wa-time")) return;
      for (var j = i + 1; j < arr.length; j++) { var t2 = arr[j].getAttribute("data-wa-time"); if (t2) { b.setAttribute("data-wa-time", t2); return; } }
      for (var k2 = i - 1; k2 >= 0; k2--) { var t3 = arr[k2].getAttribute("data-wa-time"); if (t3) { b.setAttribute("data-wa-time", t3); return; } }
    });
    /* 시간·✓✓를 가짜 글자(::after) 말고 진짜 칸으로 말풍선 맨 끝에 붙임 — 캡처해도 오른쪽 아래 그대로. 글자는 data-t 로만 넣어서 복사·줄합치기에 안 섞임 */
    arr.forEach(function (b) {
      var t = b.getAttribute("data-wa-time");
      var st = null, ch = b.children;
      for (var q = 0; q < ch.length; q++) if (ch[q].hasAttribute("data-wa-tm")) { st = ch[q]; break; }
      if (!t) { if (st) st.remove(); return; }
      if (!st) { st = document.createElement("span"); st.setAttribute("data-wa-tm", ""); st.setAttribute("aria-hidden", "true"); st.setAttribute("contenteditable", "false"); }
      if (b.lastElementChild !== st) b.appendChild(st);
      if (st.getAttribute("data-t") !== t) st.setAttribute("data-t", t);
      var me = false; try { me = b.matches(UBS); } catch (e) {}
      var sv = st.querySelector("svg");
      if (sv && !sv.hasAttribute("data-c")) { sv.remove(); sv = null; }
      if (me && !sv) st.insertAdjacentHTML("beforeend", "<svg data-c='1' viewBox='0 0 16 11' aria-hidden='true'><path d='M1 6.2l2.6 2.6L9.2 2.6' fill='none' stroke='#53BDEB' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/><path d='M6.6 8.4l.6.4L12.8 2.6' fill='none' stroke='#53BDEB' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/></svg>");
      if (!me && sv) sv.remove();
    });
    if (dirty) {
      var ks = Object.keys(TM);
      if (ks.length > 800)
        ks.slice(0, ks.length - 800).forEach(function (k) {
          delete TM[k];
        });
      try {
        localStorage.setItem(TK, JSON.stringify(TM));
      } catch (e) {}
    }
  }
  function layout() {
    document.querySelectorAll(BUB).forEach(function (b) {
      var node = b;
      for (var k = 0; k < 5; k++) {
        var par = node.parentElement;
        if (!par || par === document.body) break;
        if (par.querySelectorAll(BUB).length > 1) break;
        if (!par.hasAttribute("data-wa-row"))
          par.setAttribute("data-wa-row", "1");
        par.querySelectorAll("img").forEach(function (im) {
          if (b.contains(im) || im.closest("[data-wa-hide]") || im.closest("[data-wa-av]")) return;
          var r = im.getBoundingClientRect();
          if (r.width && r.width <= 80 && Math.abs(r.width - r.height) < 6) {
            var w = im;
            while (
              w.parentElement &&
              w.parentElement !== par &&
              w.parentElement.children.length === 1
            )
              w = w.parentElement;
            // 프사: 숨기지 않고 표시만 해 둠 → 🌿 '프사 표시'로 켜고 끔 (상대는 왼쪽, 휄소는 오른쪽)
            w.setAttribute("data-wa-av", b.matches(CBS) ? "1" : "me");
          }
        });
        if (!b.hasAttribute("data-wa-meta") && k < 2) {
          Array.prototype.forEach.call(par.children, function (ch) {
            if (
              ch === node ||
              ch.contains(b) ||
              ch.querySelector(BUB) ||
              ch.closest("[data-wa-hide]")
            )
              return;
            if (ch.tagName === "BUTTON" || ch.querySelector("button")) return;
            var txt = (ch.textContent || "").trim();
            if (txt.length > 0 && txt.length < 25) {
              // 숨기는 짧은 글은 말한 사람 이름표 → 상대 말풍선 안 위쪽에 단톡방처럼 색 이름으로 다시 보여줌
              if (!b.hasAttribute("data-wa-name") && b.matches(CBS)) {
                var hsum = 0;
                for (var q = 0; q < txt.length; q++) hsum = (hsum * 31 + txt.charCodeAt(q)) >>> 0;
                b.setAttribute("data-wa-name", txt);
                b.setAttribute("data-wa-nc", String(hsum % 10));
              }
              hide(ch);
            }
          });
        }
        node = par;
      }
      b.setAttribute("data-wa-meta", "1");
    });
  }
  function header(h) {
    var hr = h.getBoundingClientRect();
    h.querySelectorAll("button,a").forEach(function (b) {
      if (
        b.matches('[data-testid="chat-header-model"]') ||
        b.closest('[data-testid="chat-header-model"]')
      )
        return;
      var r = b.getBoundingClientRect();
      var left = r.left - hr.left;
      var aria = (
        (b.getAttribute("aria-label") || "") +
        " " +
        (b.getAttribute("title") || "")
      ).toLowerCase();
      if (
        left >= -4 &&
        left < 105 &&
        r.width > 0 &&
        r.width <= 80 &&
        r.height <= 80 &&
        !(b.textContent || "").trim() &&
        !b.querySelector("img") &&
        !/menu|model|zeta/.test(aria)
      )
        b.setAttribute("data-wa-back", "1");
      else b.removeAttribute("data-wa-back");
      if (r.width > 0 && r.width <= 64 && r.height <= 64)
        b.setAttribute("data-wa-ib", "1");
      else b.removeAttribute("data-wa-ib");
    });
    /* 오른쪽 끝 메뉴(줄 세 개) 버튼 → 왓츠앱처럼 점 세 개로 */
    var mb = null, ml = -1;
    h.querySelectorAll("button,a").forEach(function (b) {
      if (b.closest('[data-testid="chat-header-model"]') || b.hasAttribute("data-wa-back") || !b.querySelector("svg") || (b.textContent || "").trim()) return;
      var r = b.getBoundingClientRect();
      if (!r.width || r.width > 64) return;
      var aria = ((b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || "")).toLowerCase();
      var sc = r.left + (/menu|메뉴/.test(aria) ? 10000 : 0);
      if (sc > ml) { ml = sc; mb = b; }
    });
    h.querySelectorAll("[data-wa-menu]").forEach(function (x) { if (x !== mb) x.removeAttribute("data-wa-menu"); });
    if (mb && mb.getBoundingClientRect().left > hr.left + hr.width * 0.6) mb.setAttribute("data-wa-menu", "1");
    /* 일코 모드: 영상통화·전화 아이콘(장식) */
    var ck = h.querySelector("#wa-ikcall");
    if (IK === "on" && mb && mb.hasAttribute("data-wa-menu")) {
      if (!ck) {
        ck = document.createElement("span");
        ck.id = "wa-ikcall";
        ck.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 10.5l5-3v9l-5-3z"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
        if (getComputedStyle(h).position === "static") h.style.position = "relative";
        h.appendChild(ck);
      }
      var mr2 = mb.getBoundingClientRect();
      ck.style.right = Math.round(hr.right - mr2.left + 8) + "px";
      ck.style.top = Math.round(mr2.top - hr.top + (mr2.height - 24) / 2) + "px";
    } else if (ck) ck.remove();
    var tt2 = h.querySelector("#wa-iktitle");
    if (IK === "on") {
      var cnt = {}, top = "", tc = 0;
      document.querySelectorAll(CBS + "[data-wa-name]").forEach(function (x) {
        var n = x.getAttribute("data-wa-name");
        cnt[n] = (cnt[n] || 0) + 1;
        if (cnt[n] > tc) { tc = cnt[n]; top = n; }
      });
      var nm = CN || top;
      /* 원래 제목(플롯 이름) 글자 숨김: 버튼·우리가 넣은 것 빼고 글자가 있는 칸 전부 */
      if (nm) h.querySelectorAll("h1,h2,h3,h4,p,span,strong,b,div").forEach(function (el) {
        if (el.closest("[data-wa-back],[data-wa-menu],#wa-iktitle,#wa-ikcall,[data-testid='chat-header-model']")) return;
        var own = "";
        el.childNodes.forEach(function (n) { if (n.nodeType === 3) own += n.nodeValue; });
        if (own.trim()) el.setAttribute("data-wa-ikhide", "1");
      });
      if (nm) h.querySelectorAll("button,a").forEach(function (b) {
        if (b.closest("[data-wa-back],[data-wa-menu],#wa-iktitle,#wa-ikcall,[data-testid='chat-header-model']") || b.hasAttribute("data-wa-back") || b.hasAttribute("data-wa-menu")) return;
        var own = "";
        b.childNodes.forEach(function (n) { if (n.nodeType === 3) own += n.nodeValue; });
        if (own.trim()) b.setAttribute("data-wa-ikhide", "1");
      });
      var avE = h.querySelector("[data-wa-avatar-img]"), bk = h.querySelector("[data-wa-back]");
      var ar = avE ? avE.getBoundingClientRect() : null, bkr = bk ? bk.getBoundingClientRect() : null;
      var L = ar && ar.width ? ar.right - hr.left + 10 : (bkr ? bkr.right - hr.left + 8 : 56);
      var R = ck ? ck.getBoundingClientRect().left - hr.left - 8 : (mb ? mb.getBoundingClientRect().left - hr.left - 8 : hr.width - 60);
      if (nm) {
        if (!tt2) {
          tt2 = document.createElement("div");
          tt2.id = "wa-iktitle";
          if (getComputedStyle(h).position === "static") h.style.position = "relative";
          h.appendChild(tt2);
        }
        if (tt2.getAttribute("data-n") !== nm) { tt2.setAttribute("data-n", nm); tt2.innerHTML = "<b></b><span>온라인</span>"; tt2.firstChild.textContent = nm; }
        tt2.style.left = Math.round(L) + "px";
        tt2.style.width = Math.max(40, Math.round(R - L)) + "px";
        tt2.style.top = "0px";
        tt2.style.height = Math.round(hr.height) + "px";
      }
    } else {
      if (tt2) tt2.remove();
      h.querySelectorAll("[data-wa-ikhide]").forEach(function (el) { el.removeAttribute("data-wa-ikhide"); });
    }
    h.querySelectorAll("img").forEach(function (im) {
      if (
        im.closest('[data-testid="chat-header-model"]') ||
        im.matches("[data-wa-avatar-img]")
      )
        return;
      var r = im.getBoundingClientRect();
      if (
        r.width >= 24 &&
        r.height >= 24 &&
        r.width <= 100 &&
        r.height <= 100 &&
        Math.abs(r.width - r.height) < 12
      ) {
        im.setAttribute("data-wa-avatar", "1");
        var w = im.parentElement;
        for (var q = 0; q < 4 && w && w !== h; q++) {
          if (w.querySelector("[data-wa-avatar-img]")) break;
          var wr = w.getBoundingClientRect();
          if (
            wr.width <= r.width + 14 &&
            wr.height <= r.height + 14 &&
            !(w.textContent || "").trim()
          ) {
            w.setAttribute("data-wa-avatar", "1");
            w = w.parentElement;
          } else break;
        }
      }
    });
  }
  function autoAvatar() {
    var h = document.querySelector(HDRS);
    if (!h) return;
    h.querySelectorAll("[data-wa-avatar-name]").forEach(function (e) {
      e.style.removeProperty("transform");
    });
    var hr = h.getBoundingClientRect();
    var back = h.querySelector("[data-wa-back]");
    if (!back) {
      var bl = null,
        bx = 1e9;
      h.querySelectorAll("button,a").forEach(function (x) {
        if (x.closest('[data-testid="chat-header-model"]')) return;
        var r = x.getBoundingClientRect();
        if (r.width > 0 && r.width <= 64 && r.left < bx) {
          bx = r.left;
          bl = x;
        }
      });
      back = bl;
    }
    var br = back ? back.getBoundingClientRect() : null;
    var src = null;
    var imgs = document.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.hasAttribute("data-wa-avatar-img")) continue;
      var u = im.currentSrc || im.src || "";
      if (/\/profile-image\//i.test(u)) {
        src = u;
        break;
      }
    }
    if (!src) return;
    var avL = (br ? br.right - hr.left : 8) + 10;
    var avT = br
      ? br.top - hr.top + (br.height - 40) / 2
      : (hr.height - 40) / 2;
    var av = h.querySelector("[data-wa-avatar-img]");
    if (!av) {
      av = document.createElement("img");
      av.alt = "";
      av.setAttribute("data-wa-avatar-img", "1");
      av.setAttribute("data-wa-avatar-added", "1");
      if (getComputedStyle(h).position === "static")
        h.style.position = "relative";
      h.appendChild(av);
    }
    if (av.getAttribute("src") !== src) av.src = src;
    av.style.left = Math.round(avL) + "px";
    av.style.top = Math.round(Math.max(0, avT)) + "px";
    var mr = h.querySelector('[data-testid="chat-header-model"]');
    var rl = mr ? mr.getBoundingClientRect().left : hr.right - 100;
    var best = null,
      ba = 1e12;
    h.querySelectorAll("h1,h2,h3,h4,p,span,strong,b,div").forEach(
      function (el) {
        if (
          el.closest('[data-testid="chat-header-model"]') ||
          el.closest("[data-wa-back]") ||
          el.hasAttribute("data-wa-avatar-img")
        )
          return;
        if (el.querySelector("svg,img")) return;
        if (
          el.children.length &&
          Array.prototype.some.call(el.children, function (c) {
            return (c.textContent || "").trim().length > 0;
          })
        )
          return;
        var tt = (el.textContent || "").trim();
        if (tt.length < 1 || tt.length > 30) return;
        if (/^zeta$/i.test(tt)) return;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (r.left < (br ? br.right - 2 : hr.left) || r.right > rl) return;
        var a = r.width * r.height;
        if (a < ba) {
          ba = a;
          best = el;
        }
      },
    );
    if (best) {
      best.setAttribute("data-wa-avatar-name", "1");
      var target = hr.left + avL + 52;
      var d = target - best.getBoundingClientRect().left;
      if (d > 1) {
        best.style.transform = "translateX(" + Math.round(d) + "px)";
        best.style.transformOrigin = "left center";
      }
    }
  }
  /* 말풍선 안에서 왼쪽 테두리가 있는 칸(> 인용 대사)을 찾아 표시 → 작대기를 테마 회색으로 */
  function quotes() {
    document.querySelectorAll('[data-sentry-component="ChatBubbleContainer"] *:not([data-wa-qc])').forEach(function (e) {
      e.setAttribute("data-wa-qc", "1");
      if (e.tagName === "BLOCKQUOTE" || parseFloat(getComputedStyle(e).borderLeftWidth) > 0) e.setAttribute("data-wa-quote", "1");
    });
  }
  function paint() {
    try { quotes(); } catch (e) {}
    var h = document.querySelector(HDRS);
    if (h) {
      mark(h, HB);
      header(h);
      autoAvatar();
      var t = h;
      for (var i = 0; i < 4; i++) {
        var p = t.parentElement;
        if (!p || p === document.body) break;
        var r = p.getBoundingClientRect();
        if (r.width > window.innerWidth * 0.5 && r.height < 170 && r.top < 90) {
          mark(p, HB);
          t = p;
        } else break;
      }
    }
    var c = document.querySelector(
      ':is([data-sentry-component="ChatComposer"],[data-wa-dock]),[data-sentry-component="ChatRoomInputArea"]',
    );
    if (c) {
      var q = c;
      for (var j = 0; j < 4; j++) {
        var pp = q.parentElement;
        if (!pp || pp === document.body) break;
        var rr = pp.getBoundingClientRect();
        if (
          rr.width > window.innerWidth * 0.5 &&
          rr.bottom >= window.innerHeight - 260 &&
          rr.height < 320
        ) {
          mark(pp, PN);
          q = pp;
        } else break;
      }
    }
    document
      .querySelectorAll('div[class*="bg-"]:not([data-wa-dark])')
      .forEach(function (d) {
        if (
          d.closest(BUB) ||
          d.closest(HDRS) ||
          d.closest('[class*="snap-x"]') || /* 프로필 고르기 카드·목록 */
          d.closest(
            '[data-sentry-component="NarratorBubble"],[data-sentry-component="InfoBoxContentView"]',
          )
        )
          return;
        var r = d.getBoundingClientRect();
        if (
          r.width < window.innerWidth * 0.4 ||
          r.top < window.innerHeight * 0.3
        )
          return;
        if (dark(d)) {
          mark(d, PN);
          d.setAttribute("data-wa-dark", "1");
        }
      });
    document.querySelectorAll("button:not([data-wa-snap])").forEach(function (x) {
      if (/스냅샷/.test(x.textContent || "") && (x.textContent || "").length < 20) x.setAttribute("data-wa-snap", "1");
    });
    layout();
    times();
    if (document.body) picker();
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) {
      m = document.createElement("meta");
      m.name = "theme-color";
      document.head.appendChild(m);
    }
    var mc = (THEMES[cur] || THEMES.classic).hb; if (m.content !== mc) m.content = mc;
  }
  paint();
  var tm = null;
  window.__waObs = new MutationObserver(function () {
    clearTimeout(tm);
    tm = setTimeout(paint, 150);
  });
  window.__waObs.observe(document.body, { childList: true, subtree: true });
  window.__waInt = setInterval(paint, 1500);
  window.__waEnter = function (e) {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229)
      return;
    var ta = e.target;
    if (!ta || ta.tagName !== "TEXTAREA") return;
    /* 메시지 수정 칸(입력창과 같은 하단 묶음 안에 뜸): 엔터 = 수정 완료(체크 버튼), Shift+엔터 = 줄바꿈. PC에서만 */
    if (!ta.closest('[data-testid="composer-input-box"]')) {
      var ed = ta.closest("[data-wa-edit]");
      if (ed) {
        if (window.innerWidth <= 860) return;
        var bs = [].slice.call(ed.querySelectorAll("button"));
        var okb = bs.filter(function (x) { var l = (x.getAttribute("aria-label") || "") + " " + (x.textContent || ""); return /save|confirm|submit|done|apply|확인|저장|완료/i.test(l) && !/cancel|close|취소|닫기/i.test(l); })[0] || bs[bs.length - 1];
        if (!okb) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!okb.disabled) okb.click();
        return;
      }
    }
    var box = ta.closest(
      ':is([data-sentry-component="ChatComposer"],[data-wa-dock]),[data-sentry-component="ChatInput"]',
    );
    if (!box) return;
    if (window.innerWidth <= 860) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var b = document.querySelector('[data-testid="chat-send-button"]');
    if (b) b.click();
  };
  window.addEventListener("keydown", window.__waEnter, true);

  /* 입력 중 점 표시: 캐릭터가 답을 쓰는 동안 글자 대신 ●●● — 말풍선을 하나 다 쓸 때마다 보여 줌. 점을 톡 누르면 쓰는 중인 글이 펼쳐짐.
     제타 채팅 목록은 줄마다 자리를 계산해서 놓는 방식이라, 줄을 없애거나 끼워 넣지 않고 "답 줄 안쪽만 가리고 그 줄에 점을 그림".
     뭔가 안 맞으면 숨기지 않고 원래대로 보여 줌(답이 안 보이는 일이 없게) */
  var tds = D.createElement("style");
  tds.id = "wa-td-css";
  var TDG = "radial-gradient(circle,var(--wa-sub) 0 3.2px,transparent 3.7px)";
  tds.textContent = 'html:not(.wa-td-peek) [data-wa-tdu]{display:none!important;}[data-wa-tdh] div:has(>div>button[aria-label="Edit message"]){display:none!important;}' +
    '[data-wa-tdd]{-webkit-touch-callout:none;}' +
    '[data-wa-tdd]::after{content:"";display:block;flex:none;align-self:flex-start;box-sizing:border-box;width:54px;height:34px;margin:3px 0 9px var(--wa-td-ml,12px);border-radius:14px;background-color:var(--wa-cb);box-shadow:0 1px .5px rgba(11,20,26,.13);cursor:pointer;' +
    'background-image:' + TDG + ',' + TDG + ',' + TDG + ';background-size:8px 8px;background-repeat:no-repeat;background-position:13px 13px,23px 13px,33px 13px;animation:waTd 1.2s infinite ease-in-out;}' +
    '@keyframes waTd{0%,60%,100%{background-position:13px 13px,23px 13px,33px 13px;}15%{background-position:13px 9px,23px 13px,33px 13px;}30%{background-position:13px 13px,23px 9px,33px 13px;}45%{background-position:13px 13px,23px 13px,33px 9px;}}';
  (D.head || D.documentElement).appendChild(tds);
  var td = { armed: false, t0: 0, len: -1, chg: 0, log: null, seen: 0, idle: false, block: false, ml: 0 };
  function tdPeek(on) { D.documentElement.classList.toggle("wa-td-peek", !!on); }
  function tdY(el) { var m = /translate3d\(\s*[-\d.]+px\s*,\s*([-\d.]+)px/.exec(el.getAttribute("style") || ""); return m ? +m[1] : NaN; }
  function tdMine(it) {
    if (it.querySelector('[data-sentry-component="RightTextContent"]')) return true;
    return [].some.call(it.querySelectorAll(".message-context-menu-trigger"), function (b) { return /self-end|bg-bubble-user|bg-gray-sub3|bg-\[rgba\(62,62,65|bg-\[#DED6FF\]/.test(String(b.className)); });
  }
  function tdClear(keep) {
    D.querySelectorAll("[data-wa-tdu]").forEach(function (c) { if (!keep || c !== keep.u) c.removeAttribute("data-wa-tdu"); });
    D.querySelectorAll("[data-wa-tdh],[data-wa-tdd]").forEach(function (c) {
      if (keep && keep.h.indexOf(c) >= 0) { if (c !== keep.d && c.hasAttribute("data-wa-tdd")) c.removeAttribute("data-wa-tdd"); return; }
      if (keep && c === keep.d) { c.removeAttribute("data-wa-tdh"); return; }
      c.removeAttribute("data-wa-tdh"); c.removeAttribute("data-wa-tdd");
    });
  }
  function tdTitle(w) {
    var sp = D.querySelector("#wa-iktitle span"); if (sp && sp.textContent !== w) sp.textContent = w;
    /* 상단바는 채팅 프레임 밖에 있어서, 바깥 화면에 알려 줌 */
    var ty = w === "온라인" ? "0" : "1";
    if (td.ty !== ty) { td.ty = ty; tell({ __wa: "set", ty: ty }); }
  }
  function tdEnd(show) {
    td.armed = false;
    tdPeek(false);
    tdClear(null);
    tdTitle("온라인");
  }
  function tdCheck() {
    try {
      if (TD !== "on") { if (td.armed || D.querySelector("[data-wa-tdh],[data-wa-tdd],[data-wa-tdu]")) tdEnd(false); td.log = null; return; }
      var log = D.querySelector('[role="log"]');
      if (!log) { if (td.armed) tdEnd(false); td.log = null; return; }
      var now = Date.now();
      if (log !== td.log) { if (td.armed) tdEnd(false); td.log = log; td.seen = now; td.idle = false; td.block = false; return; }
      var sb = D.querySelector('[data-testid="chat-send-button"]');
      var gen = !!(sb && sb.disabled); /* 제타는 답을 쓰는 동안 전송 버튼을 잠가 둠 */
      var editing = !!D.querySelector("[data-wa-edit]");
      if (!gen) { td.idle = true; td.block = false; }
      if (!td.armed) {
        if (gen && td.idle && !td.block && !editing && now - td.seen > 1500) { td.armed = true; td.t0 = now; td.len = -1; td.chg = now; td.ml = 0; }
        else return;
      }
      if (!gen || editing) { tdEnd(true); return; }
      var one = log.querySelector('div[style*="translate3d"]'), lc = one && one.parentElement;
      if (!lc) { tdEnd(true); td.block = true; return; }
      var kids = [].filter.call(lc.children, function (c) { return !isNaN(tdY(c)); }).sort(function (x, y) { return tdY(x) - tdY(y); });
      var lastK = kids[kids.length - 1], total = parseFloat(lc.style.height) || 0;
      var hide = [], host = null;
      if (lastK && (!total || tdY(lastK) + lastK.offsetHeight >= total - 120)) {
        for (var i = kids.length - 1; i >= 0; i--) { if (tdMine(kids[i])) { if (!hide.length) host = kids[i]; break; } hide.unshift(kids[i]); }
        if (hide.length) host = hide[0];
      }
      var len = hide.reduce(function (n, c) { return n + (c.textContent || "").length; }, 0);
      if (len !== td.len) { td.len = len; td.chg = now; }
      if ((hide.length && now - td.chg > 30000) || (!hide.length && now - td.t0 > 60000) || now - td.t0 > 300000) { tdEnd(true); td.block = true; return; }
      if (!td.ml) { var cb = log.querySelector('[data-sentry-component="LeftTextContent"] ' + BUB); if (cb) { var it0 = cb.closest('div[style*="translate3d"]'); var dx = it0 ? Math.round(cb.getBoundingClientRect().left - it0.getBoundingClientRect().left) : 0; if (dx > 0 && dx < 120) { td.ml = dx; D.documentElement.style.setProperty("--wa-td-ml", dx + "px"); } } }
      /* 말풍선이 여러 개면 다 쓴 말풍선은 바로 보여 주고, 지금 쓰는 마지막 말풍선만 가림 */
      var unit = null;
      if (hide.length) {
        var li = hide[hide.length - 1], bs = li.querySelectorAll(".message-context-menu-trigger");
        if (bs.length) {
          /* 말풍선 한 줄만 가림(프사 포함). 더 위까지 가리면 "새 답변" 때 예전 답이 대신 보임 */
          unit = bs[bs.length - 1];
          var cap = /bg-gray-main/.test(String(unit.className)) ? 1 : 3;
          while (cap-- > 0 && unit.parentElement && unit.parentElement !== li && unit.parentElement.querySelectorAll(".message-context-menu-trigger").length === 1) unit = unit.parentElement;
        }
        else unit = li.firstElementChild;
        host = li;
      }
      tdClear({ h: hide, d: host, u: unit });
      if (unit && !unit.hasAttribute("data-wa-tdu")) unit.setAttribute("data-wa-tdu", "1");
      hide.forEach(function (c) { if (!c.hasAttribute("data-wa-tdh")) c.setAttribute("data-wa-tdh", "1"); });
      if (host && !host.hasAttribute("data-wa-tdd")) host.setAttribute("data-wa-tdd", "1");
      tdTitle("입력 중…");
    } catch (e) { try { tdEnd(true); td.block = true; } catch (e2) {} }
  }
  /* 점을 톡 누르면 쓰는 중인 글이 펼쳐지고, 다시 누르면(펼쳐진 글이나 점) 점으로 돌아감. 답이 끝나면 저절로 풀림 */
  D.addEventListener("click", function (e) {
    var t = e.target;
    if (!td.armed || !t || !t.closest) return;
    var open = D.documentElement.classList.contains("wa-td-peek"), hit = false;
    if (t.hasAttribute("data-wa-tdh") && t.hasAttribute("data-wa-tdd")) {
      var r = t.getBoundingClientRect();
      hit = e.clientX <= r.left + (td.ml || 12) + 70 && e.clientY >= r.bottom - 52;
    }
    if (!hit && open && t.closest("[data-wa-tdu]")) hit = true;
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    tdPeek(!open);
  }, true);
  D.addEventListener("contextmenu", function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute("data-wa-tdd")) e.preventDefault(); }, true);
  window.__waTd = tdCheck;
  try { new MutationObserver(tdCheck).observe(D.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
  setInterval(tdCheck, 500);
  }
  if (D.body && D.head) start();
  else D.addEventListener("DOMContentLoaded", start, { once: true });
})();

/* 2026-12-08: 채팅 프레임을 화면 전체로 펼친 뒤 메시지 수정 칸이 화면 가로 끝까지 늘어나던 것 → 채팅 줄 폭(480px)에 맞춰 가운데로 */
(function(){if(location.hostname!=='frame.pingpong.ai'||document.getElementById('zfc-editw'))return;var s=document.createElement('style');s.id='zfc-editw';s.textContent=':is([data-sentry-component="ChatComposer"],[data-wa-dock])>*{max-width:480px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box!important;}';(document.head||document.documentElement).appendChild(s);})();

/* 2026-12-08: 제타 알림창·팝업처럼 바탕과 글자색이 비슷해서 안 보이는 칸 자동 보정 (테마 10종 공통, 밝은·어두운 테마 모두) */
(function () {
  if (window.__waLit) return; window.__waLit = 1;
  var D = document, IN_FRAME_LIT = location.hostname === "frame.pingpong.ai";
  var st = D.createElement("style"); st.id = "wa-lit";
  st.textContent = "[class~=\"isolate\"][class*=\"snap-center\"] :is(h1,h2,h3,h4,h5,p,span):not(button *):not(#wa_x):not(#wa_y):not(#wa_z){color:#fff!important;-webkit-text-fill-color:#fff!important;}" +
    "[data-wa-lit-t=\"l\"]:not(#wa_x):not(#wa_y):not(#wa_z){color:#fff!important;-webkit-text-fill-color:#fff!important;}[data-wa-lit-t=\"d\"]:not(#wa_x):not(#wa_y):not(#wa_z){color:var(--wa-tx,#111B21)!important;-webkit-text-fill-color:var(--wa-tx,#111B21)!important;}" +
    "[data-wa-lit]:not(#wa_x):not(#wa_y){background-color:var(--wa-btn,#fff)!important;background-image:none!important;border-color:rgba(127,127,127,.25)!important;}" +
    "[data-wa-lit=\"pop\"]:not(#wa_x):not(#wa_y){border:1px solid var(--wa-gr,#21A963)!important;box-shadow:0 4px 16px rgba(0,0,0,.2)!important;}" +
    "[data-wa-lit]:not(#wa_x):not(#wa_y),[data-wa-lit]:not(#wa_x):not(#wa_y) *:not(button[class*=\"bg-primary\"]):not(button[class*=\"bg-primary\"] *){color:var(--wa-tx,#111B21)!important;-webkit-text-fill-color:var(--wa-tx,#111B21)!important;}";
  var on = function () { return !!D.getElementById("wa-page-vars") || !!D.querySelector('style[id^="wa-"]:not(#wa-lit)'); };
  var SKIP = /^(IMG|SVG|PATH|VIDEO|CANVAS|IFRAME|SCRIPT|STYLE|LINK|INPUT|TEXTAREA|PICTURE|SOURCE)$/;
  var rgb = function (s) { var m = s && s.match(/[\d.]+/g); if (!m || m.length < 3) return null; return { l: 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2], a: m.length > 3 ? +m[3] : 1 }; };
  var check = function (e) {
    if (!e || e.nodeType !== 1 || SKIP.test(e.tagName.toUpperCase()) || e.hasAttribute("data-wa-lit")) return;
    if (e.id && /^(wa-|sg-|zeta-visible|c2i|zfc)/.test(e.id)) return;
    if (e.closest('[class*="group/item"]')) return; /* 플롯 카드는 테마가 따로 어둡게 칠함 */
    /* 채팅 프레임 안에서는 팝업·알림창에서만 칸을 칠함 — 프로필 고르기 카드(사진 카드)를 하얗게 덮어 사진·글씨가 사라지던 것 */
    /* 팝업·알림창·서랍에서만 칸을 칠함 (홈 화면 플롯 카드·카테고리 칸을 하얗게 덮던 것, 프로필 고르기 카드 덮던 것) */
    if (IN_FRAME_LIT && !e.closest('[role="dialog"],[role="alertdialog"],[role="alert"],[role="status"],[role="menu"],[role="listbox"],[data-sonner-toast],[class*="toast"],[data-vaul-drawer]')) return;
    if (e.classList.contains("pointer-events-none") || /(^|\s)\S+:bg-/.test(String(e.className)) && !/(^|\s)bg-/.test(String(e.className))) return; /* 마우스 올릴 때만 생기는 효과 칸 */
    if (e.closest('[class*="snap-x"],[class*="snap-center"],.swiper,.swiper-slide')) return;
    var cs = getComputedStyle(e), b = rgb(cs.backgroundColor);
    if (cs.backgroundImage && cs.backgroundImage !== "none" && !/gradient/.test(cs.backgroundImage)) return; /* 사진이 깔린 칸은 덮지 않음 */
    if (!b || b.a < 0.6) return;
    var t = rgb(cs.color); if (!t) return;
    if (Math.abs(b.l - t.l) >= 70) return;
    if (!(e.textContent || "").trim()) return;
    var pop = cs.position === "fixed" || /^(status|alert|alertdialog)$/.test(e.getAttribute("role") || "") || !!(e.parentElement && getComputedStyle(e.parentElement).position === "fixed");
    e.setAttribute("data-wa-lit", pop ? "pop" : "");
  };
  /* 글자만 따로 진하게 칠해져서 어두운 칸 위에서 안 보이는 경우(대화 프로필 고르기 카드 등): 바로 뒤 바탕색에 맞춰 흰 글씨/진한 글씨로 */
  var leaf = function (e) {
    if (!e || e.nodeType !== 1 || SKIP.test(e.tagName.toUpperCase()) || e.hasAttribute("data-wa-lit-t") || e.closest('[data-wa-lit],[class*="group/item"]')) return;
    /* 말풍선(대화 기록) 안은 절대 건드리지 않음 — 팝업·알림·서랍·고르기 카드 같은 곳에서만 */
    if (e.closest('[role="log"],[data-wa-time],[data-wa-name],[data-sentry-component*="Bubble"],[data-sentry-component*="Message"]')) return;
    if (IN_FRAME_LIT && !e.closest('[role="dialog"],[role="alertdialog"],[role="alert"],[role="status"],[class*="snap-x"]')) return;
    var own = false; for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { own = true; break; }
    if (!own) return;
    var t = rgb(getComputedStyle(e).color); if (!t) return;
    var p = e, b = null;
    for (var i = 0; i < 10 && p && p !== D.body; i++, p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.backgroundImage && cs.backgroundImage !== "none" && !/gradient/.test(cs.backgroundImage)) return;
      var bb = rgb(cs.backgroundColor); if (bb && bb.a >= 0.6) { b = bb; break; }
    }
    if (!b || Math.abs(b.l - t.l) >= 70) return;
    e.setAttribute("data-wa-lit-t", b.l < 128 ? "l" : "d");
  };
  var scan = function (root) {
    if (!on() || !root || root.nodeType !== 1) return;
    if (!st.isConnected) (D.head || D.documentElement).appendChild(st);
    check(root); leaf(root);
    var all = root.getElementsByTagName("*");
    for (var i = 0; i < all.length && i < 400; i++) { check(all[i]); leaf(all[i]); }
  };
  var start = function () {
    if (!D.body) return setTimeout(start, 300);
    scan(D.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) scan(m.addedNodes[i]); });
    }).observe(D.body, { childList: true, subtree: true });
    setInterval(function () {
      if (!on()) return;
      D.querySelectorAll('[role="dialog"],[role="alertdialog"],[role="alert"],[role="status"],[data-sonner-toast],[class*="toast"],body>div[class*="fixed"]').forEach(scan);
      /* 처음 볼 때 바탕색이 아직 안 칠해져서 흰 글씨로 잘못 정한 칸 → 다시 계산 */
      if (!IN_FRAME_LIT) D.querySelectorAll("[data-wa-lit-t]").forEach(function (e) { e.removeAttribute("data-wa-lit-t"); leaf(e); });
    }, 800);
  };
  start();
})();

/* 2026-12-08: 아이폰 사파리에서 입력창을 누르면 키보드가 대화 입력창을 가리던 것 → 펼친 채팅 프레임 높이를 실제 보이는 화면(키보드 위)에 맞춤 */
(function(){if(location.hostname==='frame.pingpong.ai'||window.__zfcVV)return;window.__zfcVV=1;var vv=window.visualViewport;if(!vv)return;var R=document.documentElement;var up=function(){if(vv.scale>1.01)return;R.style.setProperty('--zfc-vvh',Math.round(vv.height)+'px');R.style.setProperty('--zfc-vvt',Math.round(vv.offsetTop)+'px');};vv.addEventListener('resize',up);vv.addEventListener('scroll',up);window.addEventListener('orientationchange',function(){setTimeout(up,300);});up();var s=document.createElement('style');s.id='zfc-vv';s.textContent=':is(html.wa-room,html.zfc-room) body iframe[src*="frame.pingpong.ai/"][src*="/index"]:not(#zfc_x){top:var(--zfc-vvt,0px)!important;bottom:auto!important;height:var(--zfc-vvh,100%)!important;}';var add=function(){if(!s.isConnected)(document.head||R).appendChild(s);};add();setInterval(add,2000);})();

/* 2026-12-19: 플러그인 '휴대폰 몰래 보기' — 폰 고르는 화면은 테마 색으로, 폰 화면 안(잠금·홈·앱)은 제타 원래 디자인 그대로.
   폰 화면은 자체 배경·글자색을 쓰는데 테마 규칙이 글자색만 덮어써서 어두운 배경에 어두운 글씨가 됐음 → 테마 규칙에서 폰 창을 통째로 빼고, 고르는 화면만 따로 칠함 */
(function () {
  if (location.hostname !== "frame.pingpong.ai" || window.__waPP) return;
  window.__waPP = 1;
  var D = document, X = '[data-testid="phone-peek-panel"]', SEL = '[data-testid="phone-peek-select"]', NOT = ":not(" + X + "," + X + " *)";
  function fix(sel) {
    var parts = [], cur = "", depth = 0, q = "", pe = -1, i, ch;
    function push() {
      var p = cur, k = pe;
      if (p.trim() && p.indexOf("phone-peek-panel") < 0) p = k >= 0 ? p.slice(0, k) + NOT + p.slice(k) : p.replace(/\s+$/, "") + NOT;
      parts.push(p); cur = ""; pe = -1;
    }
    for (i = 0; i < sel.length; i++) {
      ch = sel[i];
      if (q) { if (ch === "\\") { cur += ch + (sel[i + 1] || ""); i++; continue; } if (ch === q) q = ""; cur += ch; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === "\\") { cur += ch + (sel[i + 1] || ""); i++; continue; }
      if (ch === "(" || ch === "[") depth++;
      else if (ch === ")" || ch === "]") depth--;
      else if (ch === "," && depth === 0) { push(); continue; }
      else if (ch === ":" && sel[i + 1] === ":" && depth === 0 && pe < 0) pe = cur.length;
      cur += ch;
    }
    push();
    return parts.join(",");
  }
  function walk(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      try {
        if (r.type === 1) { var n = fix(r.selectorText); if (n !== r.selectorText) r.selectorText = n; }
        else if (r.type !== 7 && r.cssRules) walk(r.cssRules);
      } catch (e) {}
    }
  }
  function scope() {
    var ss = D.querySelectorAll("style");
    for (var i = 0; i < ss.length; i++) {
      var el = ss[i], sh = el.sheet;
      if (!sh || sh.__waPP) continue;
      sh.__waPP = 1;
      if (el.id === "wa-pp") continue;
      if (!/^wa/.test(el.id) && !/--wa-|data-wa|wa-room|#wa_/.test(el.textContent || "")) continue;
      try { walk(sh.cssRules); } catch (e) {}
    }
  }
  var st = D.createElement("style");
  st.id = "wa-pp";
  st.textContent =
    X + "{-webkit-text-fill-color:currentcolor;}" +
    SEL + "{background-color:var(--wa-bg)!important;background-image:var(--wa-doodle)!important;background-size:520px 520px!important;background-position:0 0!important;background-repeat:repeat!important;}" +
    SEL + ">h3{color:var(--wa-tx)!important;}" +
    SEL + ' button:not([data-testid]) span[class*="line-clamp"]{color:var(--wa-sub)!important;}' +
    SEL + ' button:not([data-testid]) span[class*="line-clamp"][class~="text-white"]{color:var(--wa-tx)!important;}' +
    SEL + ' span[class*="shadow-[0_0_0_2px"]{box-shadow:0 0 0 2px var(--wa-bg),0 0 0 4px var(--wa-gr)!important;}' +
    X + ":has(" + SEL + ') div[class*="pointer-events-none"] button{background:var(--wa-btn)!important;color:var(--wa-tx)!important;box-shadow:0 1px 4px rgba(0,0,0,.14)!important;}';
  (D.head || D.documentElement).appendChild(st);
  scope();
  try { new MutationObserver(scope).observe(D.head || D.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) {}
  setInterval(scope, 1500);
})();
