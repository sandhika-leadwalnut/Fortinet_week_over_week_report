import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Chart,
  LineController, BarController, DoughnutController,
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement,
  Legend, Tooltip, Title, Filler
} from 'chart.js';
import '../styles/fortinet.css';
import { KeyInsights, TabHead, HomePage, type InsightItem } from './dashParts';
import NRModal from './NRModal';
import { ImageWithFallback } from './components/figma/ImageWithFallback';
import fortinetLogo from '../imports/WhatsApp_Image_2026-10-06_at_5.36.40_PM.jpeg';

Chart.register(
  LineController, BarController, DoughnutController,
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement,
  Legend, Tooltip, Title, Filler
);

// ═══════════════════ DATA ═══════════════════
const WEEKS = ["Dec 31","Jan 07","Jan 14","Jan 21","Jan 28","Feb 04","Feb 11","Feb 18","Feb 25","Mar 04","Mar 11","Mar 18","Mar 25","Apr 01","Apr 08","Apr 15","Apr 22","Apr 29","May 06","May 13","May 20","May 27","Jun 03","Jun 10","Jun 17","Jun 24","Jul 01","Jul 08","Jul 15","Jul 22","Jul 29","Aug 05","Aug 12","Aug 19","Aug 26","Sep 02","Sep 09","Sep 16","Sep 23","Sep 30","Oct 07","Oct 14","Oct 21","Oct 28","Nov 04","Nov 11","Nov 18","Nov 25","Dec 02","Dec 09"];

const CAT_STATS: Record<string, {total:number;valid:number;rank1:number;avg_rank:number;improving:number;declining:number;pct:number|string;tofu_mofu:number;bofu:number;not_ranking:number;tofu_r1:number;bofu_r1:number;isNew?:boolean}> = {
  // Source: Semrush · Dec 09, 2026 · Page 1 & Position 1 · WoW = Dec 02→Dec 09
  // valid = Page 1 (rank 1-10) | rank1 = Position 1 | improving/declining/not_ranking = Dec 02→Dec 09
  "Top Opportunities":{total:49, valid:25, rank1:12, avg_rank:9.1, improving:12, declining:22, pct:51, tofu_mofu:48, bofu:1, not_ranking:14, tofu_r1:12, bofu_r1:0},
  "NAC":{total:80, valid:49, rank1:32, avg_rank:7.1, improving:19, declining:37, pct:61.3, tofu_mofu:72, bofu:8, not_ranking:18, tofu_r1:28, bofu_r1:4},
  "NGFW":{total:141, valid:78, rank1:58, avg_rank:8.7, improving:30, declining:66, pct:55.3, tofu_mofu:111, bofu:30, not_ranking:24, tofu_r1:47, bofu_r1:11},
  "Zero Trust":{total:20, valid:7, rank1:6, avg_rank:24.1, improving:1, declining:11, pct:35, tofu_mofu:19, bofu:1, not_ranking:1, tofu_r1:5, bofu_r1:1},
  "SD-WAN":{total:130, valid:78, rank1:66, avg_rank:9, improving:37, declining:44, pct:60, tofu_mofu:120, bofu:10, not_ranking:25, tofu_r1:62, bofu_r1:4},
  "AI Cybersecurity":{total:136, valid:27, rank1:14, avg_rank:14.3, improving:15, declining:61, pct:19.9, tofu_mofu:112, bofu:24, not_ranking:87, tofu_r1:12, bofu_r1:2,isNew:true},
  "OT Security":{total:46, valid:21, rank1:13, avg_rank:13, improving:15, declining:22, pct:45.7, tofu_mofu:38, bofu:8, not_ranking:6, tofu_r1:13, bofu_r1:0,isNew:true},
  "Quantum Security":{total:28, valid:6, rank1:2, avg_rank:13.9, improving:6, declining:15, pct:21.4, tofu_mofu:28, bofu:0, not_ranking:16, tofu_r1:2, bofu_r1:0,isNew:true},
  "SASE":{total:30, valid:20, rank1:16, avg_rank:7.7, improving:4, declining:10, pct:66.7, tofu_mofu:28, bofu:2, not_ranking:0, tofu_r1:15, bofu_r1:1,isNew:true},
  "Cloud Security":{total:157, valid:67, rank1:42, avg_rank:12.5, improving:40, declining:57, pct:42.7, tofu_mofu:149, bofu:8, not_ranking:26, tofu_r1:38, bofu_r1:4,isNew:true},
  "SecOps":{total:115, valid:33, rank1:22, avg_rank:12.9, improving:27, declining:27, pct:28.7, tofu_mofu:111, bofu:4, not_ranking:53, tofu_r1:19, bofu_r1:3,isNew:true}
};

// Previous week (Dec 02, 2026 · wk49) per category — derived from the 11-category CSV "Avg Base Rank for Week of Dec 02, 2026" column (Cloud Security & SecOps start tracking Dec 09)
// Same method that reproduces the current-week (Dec 09) CAT_STATS exactly. Used only by the two comparison bar charts.
const PREV_STATS: Record<string,{total:number;valid:number;not_ranking:number;avg_rank:number}> = {
  "Top Opportunities":{total:49,valid:21,not_ranking:7,avg_rank:14.2},
  "NAC":{total:80,valid:44,not_ranking:10,avg_rank:9.8},
  "NGFW":{total:141,valid:88,not_ranking:6,avg_rank:11.3},
  "Zero Trust":{total:20,valid:12,not_ranking:0,avg_rank:12.7},
  "SD-WAN":{total:130,valid:72,not_ranking:14,avg_rank:12.8},
  "AI Cybersecurity":{total:136,valid:32,not_ranking:50,avg_rank:18.1},
  "OT Security":{total:46,valid:23,not_ranking:1,avg_rank:14.3},
  "Quantum Security":{total:28,valid:8,not_ranking:6,avg_rank:22.7},
  "SASE":{total:30,valid:27,not_ranking:1,avg_rank:3.1},
  "Cloud Security":{total:157,valid:84,not_ranking:48,avg_rank:6.8},
  "SecOps":{total:115,valid:28,not_ranking:70,avg_rank:7.9}
};

const WEEKLY_R1: Record<string, number[]> = {
  // Source CSV · count of keywords at Rank #1 each week · Dec31→Dec02
  "Top Opportunities":[21,18,20,22,20,16,22,23,27,26,26,18,19,30,28,35,32,28,31,32,29,24,27,22,27,23,23,22,24,19,20,16,19,21,22,13,18,20,18,16,22,24,28,27,20,24,25,27,17,12],
  "NAC":              [48,36,46,49,38,43,44,48,48,50,50,40,47,51,48,54,52,53,51,58,52,41,53,47,59,57,46,46,44,41,33,33,39,35,43,43,37,40,43,49,48,60,53,53,47,56,48,61,40,32],
  "NGFW":             [93,87,89,96,82,75,73,105,92,110,103,95,94,103,105,118,119,109,112,112,105,82,109,114,108,111,103,104,98,99,87,85,98,99,94,93,90,79,108,91,82,94,100,86,97,98,96,113,83,58],
  "Zero Trust":       [13,13,14,14,14,10,9,16,17,13,16,15,13,14,17,16,13,15,16,17,14,12,13,16,12,14,19,16,15,16,17,17,16,12,16,15,14,16,18,11,15,14,17,14,16,16,16,15,12,6],
  "SD-WAN":           [80,54,86,79,64,59,59,75,88,73,73,68,80,96,96,90,96,93,85,80,70,54,67,73,76,75,82,66,69,45,45,53,63,67,65,73,62,42,78,54,53,61,49,45,57,72,78,88,61,66],
  "AI Cybersecurity": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,7,5,5,4,37,39,44,38,31,32,38,37,37,46,44,42,38,33,26,53,30,14],
  "OT Security":      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,15,15,12,14,17,20,20,19,22,29,22,26,26,26,25,30,27,21,31,21,13],
  "Quantum Security": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,11,14,16,13,14,15,17,14,14,12,16,15,15,12,17,15,13,14,14,9,13,7,2],
  "SASE":             [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,23,22,20,17,22,25,22,24,23,20,21,26,23,20,22,25,24,23,23,24,25,23,16],
  "Cloud Security": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,63,42],
  "SecOps":         [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,23,22]
};

// Weekly average base rank per category · all 50 weeks · Source CSV Dec 09 2026
const WEEKLY_AVG_RANK: Record<string, (number|null)[]> = {
  "Top Opportunities":[7.49,8.19,7.02,8.11,7.81,7.76,6.11,6.36,5.23,4.76,4.98,6.6,4.72,5.0,4.79,4.96,5.54,7.06,5.68,5.69,5.13,5.98,5.76,6.31,4.65,7.5,9.22,8.64,9.25,9.47,8.4,8.18,7.39,7.82,8.73,8.09,9.95,9.17,9.35,9.6,6.88,7.33,6.91,7.14,8.38,8.05,8.26,5.59,14.17,9.06],
  "NAC":              [3.37,5.46,3.97,4.62,5.76,5.97,3.36,3.57,4.57,3.71,4.72,6.53,3.27,3.41,2.84,4.03,4.26,2.87,3.08,3.03,2.53,2.72,2.41,3.05,2.87,2.43,4.07,3.43,3.66,3.68,3.68,3.82,3.72,3.56,3.36,3.49,4.49,3.48,4.79,2.52,5.08,2.35,3.47,3.83,5.32,3.08,4.72,3.03,9.83,7.15],
  "NGFW":             [3.42,3.2,3.06,3.09,3.3,3.34,3.57,2.5,2.52,2.35,2.52,2.64,2.59,2.73,2.7,2.33,2.06,2.41,2.08,2.26,2.26,3.04,2.63,2.15,2.52,2.65,2.25,2.35,2.34,2.45,3.72,2.96,2.64,2.44,2.89,3.06,3.71,3.15,2.71,3.33,3.48,3.88,3.33,5.26,3.87,4.17,4.22,2.45,11.33,8.71],
  "Zero Trust":       [6.8,3.75,3.5,3.0,3.6,3.37,5.95,2.85,2.75,4.8,3.2,3.4,3.3,3.75,2.65,1.95,3.32,2.45,4.15,2.1,2.95,4.05,3.85,2.75,5.4,3.0,1.35,2.35,2.8,2.05,1.8,1.95,2.0,4.1,1.85,3.0,2.75,1.7,1.8,5.45,6.3,3.25,2.05,3.0,3.55,3.7,3.65,3.2,12.7,24.05],
  "SD-WAN":           [6.21,8.11,6.32,6.16,7.45,7.96,6.45,5.95,5.59,6.0,7.36,7.22,3.96,2.91,5.03,4.8,4.98,5.02,5.02,5.74,4.04,5.11,4.5,4.04,4.32,3.66,3.0,3.55,3.68,5.52,5.72,4.19,4.66,4.47,4.59,3.11,3.72,4.75,4.04,5.55,7.21,6.66,7.47,9.57,7.73,5.67,4.59,4.56,12.76,9.05],
  "AI Cybersecurity": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,6.8,2.9,7.78,8.56,7.22,10.43,11.21,9.85,8.93,8.74,8.65,9.7,8.35,7.48,8.4,9.25,11.11,15.99,11.51,14.98,9.46,18.14,14.35],
  "OT Security":      [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,1.0,7.86,8.63,7.36,5.82,6.18,7.24,6.6,8.07,6.7,7.98,7.43,8.02,7.09,7.91,8.27,5.39,4.25,7.36,5.91,14.27,12.97],
  "Quantum Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,10.48,7.33,4.95,7.32,7.67,5.76,4.25,5.95,6.33,7.14,5.68,4.91,5.64,7.59,7.0,6.15,9.52,9.9,8.05,13.33,11.96,22.73,13.92],
  "SASE":             [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,2.72,1.86,3.29,3.68,2.97,1.9,2.18,2.23,2.03,2.46,2.66,1.97,1.82,3.0,2.61,1.9,2.83,3.6,1.93,1.72,2.17,3.1,7.73],
  "Cloud Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,6.76,12.55],
  "SecOps":         [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,7.93,12.87]
};

// Page 1 (rank 1-10) count per week per category · Source CSV Dec 09 2026
const WEEKLY_PAGE1: Record<string, number[]> = {
  "Top Opportunities":[37,36,39,36,35,35,39,37,40,38,41,40,41,41,42,38,37,34,35,39,37,34,35,32,35,35,30,31,31,35,35,31,35,32,31,30,27,30,32,26,29,31,32,31,27,30,33,38,21,25],
  "NAC":              [72,74,72,71,70,70,72,73,71,73,72,70,75,74,73,68,67,75,71,73,73,72,71,70,71,72,70,71,69,70,72,70,70,71,71,71,69,71,67,73,62,72,70,67,63,67,66,72,44,49],
  "NGFW":             [133,132,134,133,131,134,134,135,136,136,135,137,135,135,135,134,137,135,137,135,134,133,132,133,131,131,133,134,135,134,131,133,134,134,130,128,126,129,131,130,126,127,132,114,124,122,125,134,88,78],
  "Zero Trust":       [16,17,18,20,18,19,16,19,19,17,17,18,19,18,19,19,17,20,18,20,20,19,18,19,16,18,20,19,19,20,19,19,20,18,19,18,19,19,20,17,18,19,20,19,18,18,18,18,12,7],
  "SD-WAN":           [110,105,109,107,104,101,108,109,109,109,105,104,109,112,105,107,109,110,107,107,100,100,102,101,99,105,104,104,99,98,101,102,103,103,102,99,99,99,106,97,94,98,97,84,92,94,106,108,72,78],
  "AI Cybersecurity": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,7,9,7,6,6,58,54,60,52,59,60,57,62,59,61,62,54,50,49,48,62,32,27],
  "OT Security":      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,32,30,35,36,37,39,38,38,40,39,37,34,36,34,33,38,39,36,39,23,21],
  "Quantum Security": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,14,16,17,14,16,17,17,16,16,16,18,16,18,13,17,16,16,14,14,14,16,8,6],
  "SASE":             [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,26,27,27,27,27,28,28,29,28,27,27,29,27,29,27,28,26,28,27,29,28,27,20],
  "Cloud Security": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,84,67],
  "SecOps":         [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,28,33]
};

import { KW, TOP_VOL, CAT_KEYWORDS, BACKLINK_KWS, NO_BACKLINK_KWS, RANK1_KEYWORDS, FunnelKW, TOP_TOFU_R1_KWS, TOP_BOFU_R1_KWS, solidR1, volatileKws } from './keywords';

// Week-over-week stats — CSV "FORT_Week_Over_Week_Rankings…__5_.csv" · Aug 26→Sep 02, 2026
// All 932 keywords · 11 categories (Cloud Security & SecOps have no prior-week position, so they are excluded from gaining/declining) · gaining = NR→ranking OR rank improved, declining=rank fell or ranking→NR
// bothNr = keywords where both weeks were NR
type WowStat = {improving:number;declining:number;stable:number;net:number;bothNr:number;tracked:number;total:number};
const WOW_STATS: Record<string, WowStat> = {
  // Week-over-week stats · Dec 02→Dec 09, 2026 · source: 9_Category_With_AIO.csv
  'Top Opportunities': {improving:12, declining:22, stable:15, bothNr:3,  net:-10,  tracked:49,  total:49},
  'NAC': {improving:19, declining:37, stable:24, bothNr:4,  net:-18,  tracked:80,  total:80},
  'NGFW': {improving:30, declining:66, stable:45, bothNr:2,  net:-36,  tracked:141,  total:141},
  'Zero Trust': {improving:1, declining:11, stable:8, bothNr:0,  net:-10,  tracked:20,  total:20},
  'SD-WAN': {improving:37, declining:44, stable:49, bothNr:8,  net:-7,  tracked:130,  total:130},
  'SASE': {improving:4, declining:10, stable:16, bothNr:0,  net:-6,  tracked:30,  total:30},
  'Quantum Security': {improving:6, declining:15, stable:7, bothNr:6,  net:-9,  tracked:28,  total:28},
  'AI Cybersecurity': {improving:15, declining:61, stable:60, bothNr:49,  net:-46,  tracked:136,  total:136},
  'OT Security': {improving:15, declining:22, stable:9, bothNr:1,  net:-7,  tracked:46,  total:46},
  'Cloud Security': {improving:40, declining:57, stable:60, bothNr:22,  net:-17,  tracked:157,  total:157},
  'SecOps': {improving:27, declining:27, stable:61, bothNr:47,  net:0,  tracked:115,  total:115},
};

// Top movers per category — Dec 02 → Dec 09 2026
const WOW_MOVERS: Record<string, {gainers:{kw:string;vol:number;from:string;to:string;d:number}[];decliners:{kw:string;vol:number;from:string;to:string;d:number}[]}> = {
  // Top movers per category — Dec 02 → Dec 09 2026 · source: 11 Category With AIO Data.csv · top 3 by highest SV (Cloud Security & SecOps start tracking Dec 09)
  'Top Opportunities': {
    gainers:   [{kw:"cybersecurity",vol:201000,from:'39',to:'4',d:35},{kw:"phishing",vol:49500,from:'33',to:'1',d:32},{kw:"wan",vol:33100,from:'21',to:'7',d:14}],
    decliners: [{kw:"vpn",vol:673000,from:'12',to:'20',d:-8},{kw:"zero day",vol:368000,from:'6',to:'23',d:-17},{kw:"what is a firewall",vol:135000,from:'1',to:'10',d:-9}],
  },
  'NAC': {
    gainers:   [{kw:"what is iam",vol:1900,from:'27',to:'1',d:26},{kw:"network access control solutions",vol:1000,from:'23',to:'1',d:22},{kw:"access control management",vol:720,from:'36',to:'8',d:28}],
    decliners: [{kw:"network access control",vol:2900,from:'1',to:'7',d:-6},{kw:"nac network",vol:1300,from:'1',to:'8',d:-7},{kw:"iot device security",vol:1000,from:'1',to:'25',d:-24}],
  },
  'NGFW': {
    gainers:   [{kw:"firewall",vol:27100,from:'59',to:'32',d:27},{kw:"network security firewall",vol:2400,from:'57',to:'4',d:53},{kw:"network security firewall",vol:2400,from:'57',to:'4',d:53}],
    decliners: [{kw:"what is a firewall",vol:135000,from:'1',to:'10',d:-9},{kw:"firewalls",vol:5400,from:'1',to:'29',d:-28},{kw:"firewall configuration",vol:5400,from:'5',to:'18',d:-13}],
  },
  'Zero Trust': {
    gainers:   [{kw:"zero trust networking",vol:590,from:'101',to:'20',d:81}],
    decliners: [{kw:"zero trust",vol:9900,from:'21',to:'33',d:-12},{kw:"zero trust security",vol:5400,from:'1',to:'34',d:-33},{kw:"what is zero trust",vol:2400,from:'1',to:'21',d:-20}],
  },
  'SD-WAN': {
    gainers:   [{kw:"wan",vol:33100,from:'21',to:'7',d:14},{kw:"wan definition",vol:6600,from:'23',to:'22',d:1},{kw:"what is sd wan",vol:1900,from:'57',to:'1',d:56}],
    decliners: [{kw:"sd wan",vol:6600,from:'1',to:'4',d:-3},{kw:"sd-wan",vol:6600,from:'1',to:'9',d:-8},{kw:"what is wan",vol:2900,from:'1',to:'13',d:-12}],
  },
  'SASE': {
    gainers:   [{kw:"Sse",vol:14800,from:'26',to:'10',d:16},{kw:"Sase Meaning",vol:4400,from:'6',to:'1',d:5},{kw:"How Does Sase Work",vol:50,from:'19',to:'1',d:18}],
    decliners: [{kw:"What Is Sase",vol:3600,from:'1',to:'13',d:-12},{kw:"Sase Solutions",vol:1900,from:'1',to:'18',d:-17},{kw:"Sase Definition",vol:1000,from:'1',to:'22',d:-21}],
  },
  'Quantum Security': {
    gainers:   [{kw:"quantum encryption",vol:2900,from:'80',to:'10',d:70},{kw:"q-day",vol:720,from:'27',to:'1',d:26},{kw:"quantum safe encryption",vol:390,from:'53',to:'14',d:39}],
    decliners: [{kw:"HNDL",vol:1000,from:'1',to:'2',d:-1},{kw:"quantum security",vol:880,from:'20',to:'22',d:-2},{kw:"quantum computing security",vol:170,from:'1',to:'32',d:-31}],
  },
  'AI Cybersecurity': {
    gainers:   [{kw:"AI security",vol:6600,from:'21',to:'12',d:9},{kw:"what is aiops",vol:1900,from:'27',to:'6',d:21},{kw:"deepfakes meaning",vol:1000,from:'19',to:'17',d:2}],
    decliners: [{kw:"AI in cybersecurity",vol:22200,from:'1',to:'22',d:-21},{kw:"ai data center",vol:5400,from:'29',to:'34',d:-5},{kw:"deepfake ai",vol:5400,from:'3',to:'28',d:-25}],
  },
  'OT Security': {
    gainers:   [{kw:"what is operational technology",vol:720,from:'23',to:'12',d:11},{kw:"operational technology cyber security",vol:390,from:'27',to:'18',d:9},{kw:"ot devices",vol:390,from:'20',to:'8',d:12}],
    decliners: [{kw:"ot security",vol:3600,from:'1',to:'44',d:-43},{kw:"ot cybersecurity",vol:1600,from:'1',to:'50',d:-49},{kw:"what is ot security",vol:1000,from:'1',to:'7',d:-6}],
  },
  'Cloud Security': {
    gainers:   [{kw:"cloud security",vol:9900,from:'24',to:'22',d:2},{kw:"cloud infrastructure",vol:3600,from:'16',to:'1',d:15},{kw:"CWPP",vol:2400,from:'17',to:'14',d:3}],
    decliners: [{kw:"cloud security tips",vol:823000,from:'1',to:'13',d:-12},{kw:"cloud network security",vol:2400,from:'37',to:'55',d:-18},{kw:"what is cloud security",vol:1600,from:'19',to:'23',d:-4}],
  },
  'SecOps': {
    gainers:   [{kw:"Security as a Service providers",vol:590,from:'12',to:'1',d:11},{kw:"SECaaS examples",vol:20,from:'2',to:'1',d:1},{kw:"SECaaS use cases",vol:0,from:'3',to:'1',d:2}],
    decliners: [{kw:"SIEM",vol:22200,from:'15',to:'40',d:-25},{kw:"What is SIEM",vol:5400,from:'18',to:'31',d:-13},{kw:"Security information and event management",vol:4400,from:'14',to:'20',d:-6}],
  },
};

// WoW distribution buckets · Dec 02→Dec 09 · ↑20+,↑10-20,↑5-10,↑1-5,Stable,↓1-5,↓5-10,↓10-20,↓20+
// Computed from 9_Category_With_AIO.csv (keywords with both weeks ranked)
const WOW_DIST = [69,29,12,25,212,44,53,66,81];

// All keywords flattened with WoW delta for the full keyword risk table · Dec 02→Dec 09
const ALL_KW_WOW = (()=>{
  const rows: {keyword:string;category:string;vol:number;aug12:number|null;aug19:number|null;delta:number|null}[] = [];
  for(const [cat,kws] of Object.entries(CAT_KEYWORDS)){
    for(const kw of kws){
      const aug12=kw.ranks[48]??null;  // Dec 02 rank
      const aug19=kw.ranks[49]??null;  // Dec 09 rank
      const delta=(aug12!=null&&aug19!=null)?aug19-aug12:null;
      rows.push({keyword:kw.keyword,category:cat,vol:kw.vol_jan26,aug12,aug19,delta});
    }
  }
  rows.sort((a,b)=>{
    if(a.delta==null&&b.delta==null) return 0;
    if(a.delta==null) return 1;
    if(b.delta==null) return -1;
    return a.delta-b.delta; // most improved (negative delta) first
  });
  return rows;
})();

const WOW_MOVERS_FUNNEL: Record<string,{TOFU:{kw:string,vol:number,from:number,to:number,d:number}[],MOFU:{kw:string,vol:number,from:number,to:number,d:number}[],BOFU:{kw:string,vol:number,from:number,to:number,d:number}[]}> = {
  // Dec 02 → Dec 09 2026 · Source: 11 Category With AIO Data.csv
  'Top Opportunities': {
    TOFU: [{kw:"ips",vol:49500,from:0,to:10,d:99},{kw:"what is ddos",vol:3600,from:0,to:34,d:99},{kw:"cybersecurity",vol:201000,from:39,to:4,d:35},{kw:"phishing",vol:49500,from:33,to:1,d:32},{kw:"firewall",vol:27100,from:59,to:32,d:27},{kw:"encryption definition",vol:6600,from:22,to:1,d:21},{kw:"what is a proxy server",vol:18100,from:22,to:4,d:18},{kw:"wan",vol:33100,from:21,to:7,d:14},{kw:"ransomware",vol:33100,from:20,to:9,d:11},{kw:"ddos meaning",vol:8100,from:19,to:10,d:9},{kw:"proxy",vol:201000,from:10,to:10,d:0},{kw:"what is malware",vol:135000,from:1,to:1,d:0},{kw:"what is phishing",vol:74000,from:0,to:0,d:0},{kw:"malware",vol:40500,from:1,to:1,d:0},{kw:"ddos",vol:33100,from:1,to:1,d:0},{kw:"internet of things",vol:22200,from:0,to:0,d:0},{kw:"ddos attack",vol:18100,from:1,to:1,d:0},{kw:"sase",vol:14800,from:2,to:2,d:0},{kw:"single sign on",vol:12100,from:12,to:12,d:0},{kw:"oauth",vol:12100,from:1,to:1,d:0},{kw:"access control",vol:12100,from:1,to:1,d:0},{kw:"phishing email",vol:9900,from:0,to:0,d:0},{kw:"byod",vol:9900,from:1,to:1,d:0},{kw:"sdwan",vol:6600,from:1,to:1,d:0},{kw:"802.1 x",vol:1000,from:1,to:1,d:0},{kw:"iam",vol:33100,from:23,to:0,d:-99},{kw:"iot",vol:27100,from:25,to:0,d:-99},{kw:"phishing definition",vol:27100,from:24,to:0,d:-99},{kw:"encryption",vol:22200,from:22,to:0,d:-99},{kw:"saml",vol:18100,from:22,to:0,d:-99},{kw:"multi factor authentication",vol:14800,from:28,to:0,d:-99},{kw:"two factor authentication",vol:12100,from:19,to:0,d:-99},{kw:"what is a proxy",vol:12100,from:21,to:0,d:-99},{kw:"malware definition",vol:8100,from:22,to:0,d:-99},{kw:"network firewall",vol:3600,from:33,to:0,d:-99},{kw:"network firewalls",vol:720,from:53,to:0,d:-99},{kw:"firewalls",vol:5400,from:1,to:29,d:-28},{kw:"qos",vol:9900,from:1,to:23,d:-22},{kw:"zero day",vol:368000,from:6,to:23,d:-17},{kw:"proxy server",vol:33100,from:1,to:14,d:-13},{kw:"what is a firewall",vol:135000,from:1,to:10,d:-9},{kw:"vpn",vol:673000,from:12,to:20,d:-8},{kw:"sd-wan",vol:6600,from:1,to:9,d:-8},{kw:"ethernet switching",vol:260,from:9,to:16,d:-7},{kw:"what is ips",vol:3600,from:1,to:7,d:-6},{kw:"sd wan",vol:6600,from:1,to:4,d:-3},{kw:"how does vpn work",vol:4400,from:1,to:2,d:-1}],
    MOFU: [{kw:"vpn service",vol:9900,from:0,to:1,d:99}],
    BOFU: [{kw:"ethernet switch",vol:14800,from:0,to:14,d:99}],
  },
  'NAC': {
    TOFU: [{kw:"acl network",vol:720,from:0,to:1,d:99},{kw:"bring your own device policy",vol:720,from:0,to:1,d:99},{kw:"iam definition",vol:260,from:0,to:1,d:99},{kw:"acls networking",vol:210,from:0,to:1,d:99},{kw:"access control examples",vol:110,from:0,to:1,d:99},{kw:"access control management",vol:720,from:36,to:8,d:28},{kw:"network access control list",vol:480,from:30,to:2,d:28},{kw:"what is iam",vol:1900,from:27,to:1,d:26},{kw:"networking acl",vol:90,from:27,to:1,d:26},{kw:"what is an acl networking",vol:210,from:28,to:3,d:25},{kw:"security on iot devices",vol:30,from:24,to:1,d:23},{kw:"network access control solutions",vol:1000,from:23,to:1,d:22},{kw:"cyber security iot devices",vol:30,from:20,to:1,d:19},{kw:"network access control device",vol:50,from:19,to:3,d:16},{kw:"nac tools",vol:50,from:21,to:6,d:15},{kw:"access control list example",vol:140,from:5,to:1,d:4},{kw:"network access control policy",vol:40,from:21,to:18,d:3},{kw:"cyber security in iot devices",vol:50,from:32,to:31,d:1},{kw:"access control",vol:12100,from:1,to:1,d:0},{kw:"byod",vol:9900,from:1,to:1,d:0},{kw:"iot security",vol:3600,from:1,to:1,d:0},{kw:"bring your own device",vol:2400,from:0,to:0,d:0},{kw:"what is access control",vol:1000,from:1,to:1,d:0},{kw:"internet of things security",vol:880,from:1,to:1,d:0},{kw:"what is iot security",vol:880,from:1,to:1,d:0},{kw:"access control lists",vol:720,from:1,to:1,d:0},{kw:"access control definition",vol:320,from:1,to:1,d:0},{kw:"access control methods",vol:260,from:1,to:1,d:0},{kw:"access control meaning",vol:260,from:1,to:1,d:0},{kw:"network access control system",vol:210,from:1,to:1,d:0},{kw:"nac network access",vol:210,from:1,to:1,d:0},{kw:"acl firewall",vol:110,from:0,to:0,d:0},{kw:"nac technology",vol:110,from:1,to:1,d:0},{kw:"access control in network security",vol:90,from:1,to:1,d:0},{kw:"what is iam security",vol:50,from:1,to:1,d:0},{kw:"network access control methods",vol:20,from:1,to:1,d:0},{kw:"access control methods in computer networks",vol:20,from:1,to:1,d:0},{kw:"identity access management",vol:2900,from:25,to:0,d:-99},{kw:"iam identity access management",vol:1900,from:21,to:0,d:-99},{kw:"access control security",vol:1300,from:9,to:0,d:-99},{kw:"identity and access management system",vol:720,from:24,to:0,d:-99},{kw:"what is identity and access management",vol:590,from:20,to:0,d:-99},{kw:"network access control software",vol:320,from:28,to:0,d:-99},{kw:"access control list in networking",vol:140,from:21,to:0,d:-99},{kw:"acls security",vol:110,from:20,to:0,d:-99},{kw:"types of access control list",vol:50,from:23,to:0,d:-99},{kw:"benefits of access control list",vol:40,from:23,to:0,d:-99},{kw:"nac security solution",vol:30,from:1,to:0,d:-99},{kw:"nac computer",vol:20,from:31,to:0,d:-99},{kw:"nac computer security",vol:20,from:20,to:0,d:-99},{kw:"acl access control lists",vol:10,from:1,to:0,d:-99},{kw:"iot network security",vol:320,from:1,to:41,d:-40},{kw:"iot network security",vol:320,from:1,to:41,d:-40},{kw:"iot device security",vol:1000,from:1,to:25,d:-24},{kw:"what is nac security",vol:30,from:1,to:24,d:-23},{kw:"network access control benefits",vol:50,from:4,to:21,d:-17},{kw:"how to secure iot devices",vol:170,from:12,to:26,d:-14},{kw:"security for iot devices",vol:70,from:10,to:22,d:-12},{kw:"network access control technologies",vol:20,from:1,to:12,d:-11},{kw:"access control services",vol:720,from:1,to:11,d:-10},{kw:"nac network",vol:1300,from:1,to:8,d:-7},{kw:"network access control",vol:2900,from:1,to:7,d:-6},{kw:"nac server",vol:20,from:1,to:7,d:-6},{kw:"nac security",vol:210,from:1,to:6,d:-5},{kw:"nac network access control",vol:110,from:1,to:5,d:-4},{kw:"what is network access control",vol:390,from:1,to:4,d:-3},{kw:"what is nac in networking",vol:390,from:1,to:4,d:-3},{kw:"nac it",vol:110,from:1,to:4,d:-3},{kw:"nac network security",vol:140,from:1,to:3,d:-2},{kw:"how to secure iot network",vol:20,from:20,to:22,d:-2},{kw:"nac cyber security",vol:390,from:1,to:2,d:-1}],
    MOFU: [{kw:"access control technologies",vol:880,from:1,to:2,d:-1}],
    BOFU: [{kw:"access control solutions",vol:1900,from:0,to:1,d:99},{kw:"access control devices",vol:590,from:0,to:0,d:0},{kw:"iot firewall",vol:70,from:1,to:1,d:0},{kw:"network access control products",vol:40,from:1,to:1,d:0},{kw:"nac service",vol:40,from:0,to:0,d:0},{kw:"nac network access control products",vol:20,from:1,to:1,d:0},{kw:"nac solutions",vol:390,from:24,to:37,d:-13},{kw:"iot security solutions",vol:1000,from:1,to:6,d:-5}],
  },
  'NGFW': {
    TOFU: [{kw:"how network firewall works",vol:40,from:69,to:1,d:68},{kw:"network security firewall",vol:2400,from:57,to:4,d:53},{kw:"network security firewall",vol:2400,from:57,to:4,d:53},{kw:"firewall",vol:27100,from:59,to:32,d:27},{kw:"firewalls explained",vol:480,from:23,to:1,d:22},{kw:"how firewall works",vol:210,from:22,to:1,d:21},{kw:"ngfw networking",vol:30,from:25,to:4,d:21},{kw:"layer 7 firewall",vol:390,from:52,to:32,d:20},{kw:"stateless firewall",vol:320,from:20,to:1,d:19},{kw:"what is a stateful firewall",vol:260,from:20,to:1,d:19},{kw:"waf firewall",vol:480,from:20,to:9,d:11},{kw:"ngfw network",vol:30,from:5,to:1,d:4},{kw:"web application firewall",vol:9900,from:1,to:1,d:0},{kw:"firewall settings",vol:1900,from:1,to:1,d:0},{kw:"stateful firewall",vol:1300,from:1,to:1,d:0},{kw:"what is waf",vol:1300,from:1,to:1,d:0},{kw:"waf security",vol:1300,from:0,to:0,d:0},{kw:"waf meaning",vol:1000,from:1,to:1,d:0},{kw:"stateful vs stateless firewall",vol:1000,from:1,to:1,d:0},{kw:"stateful inspection firewall",vol:1000,from:1,to:1,d:0},{kw:"firewall as a service",vol:1000,from:1,to:1,d:0},{kw:"types of firewall",vol:720,from:1,to:1,d:0},{kw:"stateless vs stateful firewall",vol:720,from:1,to:1,d:0},{kw:"how does a firewall work",vol:590,from:1,to:1,d:0},{kw:"proxy firewall",vol:590,from:1,to:1,d:0},{kw:"stateful firewall vs stateless firewall",vol:590,from:1,to:1,d:0},{kw:"network based firewall",vol:390,from:1,to:1,d:0},{kw:"what is a network firewall",vol:320,from:1,to:1,d:0},{kw:"waf vs firewall",vol:320,from:1,to:1,d:0},{kw:"firewall as a service providers",vol:210,from:1,to:1,d:0},{kw:"hardware firewall vs software firewall",vol:140,from:1,to:1,d:0},{kw:"proxy server firewall",vol:140,from:1,to:1,d:0},{kw:"benefits of firewall",vol:140,from:1,to:1,d:0},{kw:"utm vs firewall",vol:110,from:1,to:1,d:0},{kw:"how firewalls work",vol:90,from:1,to:1,d:0},{kw:"firewall vs waf",vol:90,from:1,to:1,d:0},{kw:"software firewall vs hardware firewall",vol:70,from:1,to:1,d:0},{kw:"distributed firewall",vol:70,from:1,to:1,d:0},{kw:"what is proxy firewall",vol:70,from:1,to:1,d:0},{kw:"what are software firewalls",vol:70,from:1,to:1,d:0},{kw:"next generation firewall vs waf",vol:70,from:1,to:1,d:0},{kw:"firewall vs utm",vol:50,from:1,to:1,d:0},{kw:"border firewall",vol:50,from:1,to:1,d:0},{kw:"enterprise security firewall",vol:50,from:1,to:1,d:0},{kw:"application proxy firewall",vol:30,from:1,to:1,d:0},{kw:"firewall utm ngfw",vol:30,from:1,to:1,d:0},{kw:"5th generation firewall",vol:30,from:0,to:0,d:0},{kw:"network firewall definition",vol:20,from:1,to:1,d:0},{kw:"transparent mode firewall",vol:20,from:1,to:1,d:0},{kw:"firewall transparent mode",vol:20,from:1,to:1,d:0},{kw:"network firewall",vol:3600,from:33,to:0,d:-99},{kw:"network firewalls",vol:720,from:53,to:0,d:-99},{kw:"firewall setup",vol:170,from:21,to:0,d:-99},{kw:"how to setup a firewall",vol:140,from:22,to:0,d:-99},{kw:"configuration of firewall",vol:40,from:20,to:0,d:-99},{kw:"how network firewall is different from application firewall",vol:40,from:1,to:0,d:-99},{kw:"application firewall and network firewall",vol:40,from:28,to:0,d:-99},{kw:"working of firewall",vol:30,from:47,to:0,d:-99},{kw:"how hardware firewall works",vol:30,from:1,to:0,d:-99},{kw:"secure web gateway vs next generation firewall",vol:30,from:35,to:0,d:-99},{kw:"ngfw layer 7 firewall",vol:30,from:37,to:0,d:-99},{kw:"ngfw vs ips",vol:30,from:1,to:0,d:-99},{kw:"how firewall works in network",vol:20,from:1,to:0,d:-99},{kw:"difference between application level firewall and network level firewall",vol:20,from:1,to:0,d:-99},{kw:"firewall defined",vol:40,from:19,to:48,d:-29},{kw:"firewalls",vol:5400,from:1,to:29,d:-28},{kw:"advantages of hardware firewall",vol:30,from:1,to:26,d:-25},{kw:"next generation firewall ngfw",vol:390,from:1,to:23,d:-22},{kw:"benefits of firewall security",vol:50,from:1,to:21,d:-20},{kw:"what is next generation firewalls",vol:40,from:1,to:21,d:-20},{kw:"what is the next generation firewall",vol:30,from:1,to:21,d:-20},{kw:"next generation firewalls ngfw",vol:20,from:1,to:21,d:-20},{kw:"transparent firewalls",vol:20,from:1,to:19,d:-18},{kw:"cloud firewall service",vol:210,from:1,to:15,d:-14},{kw:"difference between next generation firewall and standard firewall",vol:30,from:8,to:22,d:-14},{kw:"firewall configuration",vol:5400,from:5,to:18,d:-13},{kw:"perimeter firewall",vol:210,from:1,to:14,d:-13},{kw:"layer 2 firewall",vol:20,from:1,to:12,d:-11},{kw:"what does a firewall do",vol:1600,from:1,to:11,d:-10},{kw:"hardware vs software firewall",vol:170,from:1,to:11,d:-10},{kw:"what is a firewall",vol:135000,from:1,to:10,d:-9},{kw:"what is firewall in networking",vol:260,from:1,to:9,d:-8},{kw:"ngfw definition",vol:40,from:1,to:9,d:-8},{kw:"security firewall",vol:390,from:13,to:19,d:-6},{kw:"security firewall",vol:390,from:13,to:19,d:-6},{kw:"physical firewall",vol:260,from:1,to:7,d:-6},{kw:"what is next generation firewall ngfw",vol:30,from:1,to:7,d:-6},{kw:"next generation firewall meaning",vol:30,from:1,to:7,d:-6},{kw:"network firewall security",vol:4400,from:18,to:23,d:-5},{kw:"what is next generation firewall",vol:170,from:1,to:6,d:-5},{kw:"next generation firewall vs utm",vol:90,from:1,to:4,d:-3},{kw:"what is utm firewall",vol:50,from:23,to:26,d:-3},{kw:"hardware firewall",vol:4400,from:1,to:3,d:-2},{kw:"utm firewall",vol:590,from:18,to:20,d:-2}],
    MOFU: [{kw:"ngfw magic quadrant",vol:20,from:6,to:1,d:5},{kw:"next generation firewall software",vol:30,from:27,to:26,d:1},{kw:"next generation firewall benefits",vol:50,from:1,to:1,d:0},{kw:"next gen firewall magic quadrant",vol:40,from:1,to:1,d:0},{kw:"ngfw throughput",vol:30,from:1,to:1,d:0},{kw:"next generation enterprise firewall",vol:30,from:1,to:1,d:0},{kw:"what is enterprise firewall",vol:30,from:22,to:0,d:-99},{kw:"branch office firewall",vol:20,from:1,to:0,d:-99},{kw:"advantages to next generation firewalls",vol:30,from:1,to:36,d:-35},{kw:"ngfw tools",vol:20,from:1,to:24,d:-23},{kw:"next generation firewall features list",vol:30,from:1,to:23,d:-22},{kw:"next gen firewall services",vol:70,from:1,to:21,d:-20},{kw:"features of next generation firewall",vol:70,from:1,to:21,d:-20},{kw:"ngfw firewall features",vol:20,from:1,to:21,d:-20},{kw:"next generation firewall security",vol:40,from:1,to:19,d:-18},{kw:"enterprise firewall magic quadrant",vol:30,from:1,to:4,d:-3},{kw:"advantages to next generation firewall",vol:30,from:21,to:23,d:-2}],
    BOFU: [{kw:"firewall cost",vol:90,from:0,to:2,d:99},{kw:"layer 3 firewall",vol:70,from:0,to:27,d:99},{kw:"enterprise grade firewall",vol:30,from:0,to:4,d:99},{kw:"how much is a network firewall",vol:20,from:0,to:2,d:99},{kw:"physical firewall prices",vol:10,from:82,to:1,d:81},{kw:"firewall security price",vol:30,from:28,to:1,d:27},{kw:"enterprise firewall",vol:320,from:27,to:1,d:26},{kw:"enterprise firewall router",vol:40,from:27,to:1,d:26},{kw:"firewall security price in usa",vol:20,from:27,to:1,d:26},{kw:"price of hardware firewall",vol:20,from:26,to:1,d:25},{kw:"firewall price",vol:170,from:25,to:1,d:24},{kw:"network firewall security price",vol:70,from:24,to:1,d:23},{kw:"low cost firewall",vol:20,from:24,to:4,d:20},{kw:"network firewall cost",vol:70,from:19,to:1,d:18},{kw:"small business firewall",vol:720,from:20,to:15,d:5},{kw:"nexgen firewall",vol:30,from:24,to:22,d:2},{kw:"ngfw",vol:4400,from:1,to:1,d:0},{kw:"next generation firewall",vol:2400,from:11,to:11,d:0},{kw:"business firewall solutions",vol:50,from:1,to:1,d:0},{kw:"network firewall price",vol:90,from:19,to:0,d:-99},{kw:"next generation firewall appliance",vol:90,from:7,to:0,d:-99},{kw:"next generation application firewall",vol:30,from:46,to:0,d:-99},{kw:"ngfw products",vol:30,from:1,to:0,d:-99},{kw:"cheap firewall",vol:20,from:32,to:0,d:-99},{kw:"affordable firewall",vol:20,from:41,to:0,d:-99},{kw:"add a next generation firewall",vol:20,from:1,to:21,d:-20},{kw:"business firewall",vol:320,from:1,to:20,d:-19},{kw:"firewall next generation",vol:720,from:1,to:5,d:-4},{kw:"next gen firewall",vol:2400,from:19,to:21,d:-2},{kw:"firewall price comparison",vol:30,from:1,to:3,d:-2}],
  },
  'Zero Trust': {
    TOFU: [{kw:"zero trust networking",vol:590,from:101,to:20,d:81},{kw:"zero trust architecture",vol:6600,from:18,to:18,d:0},{kw:"zero trust network access",vol:2900,from:1,to:1,d:0},{kw:"zero trust model",vol:1300,from:1,to:1,d:0},{kw:"zero trust security model",vol:1300,from:1,to:1,d:0},{kw:"zero trust access",vol:720,from:1,to:1,d:0},{kw:"VPN vs ZTNA",vol:140,from:14,to:14,d:0},{kw:"what is zero trust architecture",vol:1300,from:26,to:0,d:-99},{kw:"zero trust edge",vol:260,from:1,to:80,d:-79},{kw:"what is zero trust networking",vol:70,from:16,to:68,d:-52},{kw:"what is zero trust network access",vol:720,from:27,to:63,d:-36},{kw:"zero trust security",vol:5400,from:1,to:34,d:-33},{kw:"ztna security",vol:260,from:19,to:49,d:-30},{kw:"what is zero trust security",vol:1600,from:1,to:29,d:-28},{kw:"what is zero trust",vol:2400,from:1,to:21,d:-20},{kw:"zero trust network",vol:1900,from:1,to:20,d:-19},{kw:"zero trust",vol:9900,from:21,to:33,d:-12},{kw:"VPN to ZTNA",vol:30,from:1,to:2,d:-1}],
    MOFU: [{kw:"How to migrate from VPN to ZTNA",vol:30,from:1,to:1,d:0}],
    BOFU: [{kw:"ztna",vol:5400,from:1,to:1,d:0}],
  },
  'SD-WAN': {
    TOFU: [{kw:"sdn wan",vol:260,from:0,to:1,d:99},{kw:"sd wan device",vol:210,from:0,to:1,d:99},{kw:"sd wan software",vol:140,from:0,to:1,d:99},{kw:"definition sd wan",vol:50,from:0,to:1,d:99},{kw:"whats sd wan",vol:30,from:91,to:1,d:90},{kw:"sd wan overview",vol:70,from:86,to:1,d:85},{kw:"what is sd wan",vol:1900,from:57,to:1,d:56},{kw:"software defined wan",vol:1600,from:45,to:1,d:44},{kw:"sd wan explanation",vol:110,from:31,to:4,d:27},{kw:"sd wan for enterprise",vol:50,from:27,to:1,d:26},{kw:"sd wan lan",vol:30,from:32,to:6,d:26},{kw:"sd wan concept",vol:30,from:26,to:1,d:25},{kw:"difference between sd wan and wan",vol:30,from:25,to:1,d:24},{kw:"wan sdn",vol:20,from:25,to:1,d:24},{kw:"what does sd wan mean",vol:50,from:24,to:1,d:23},{kw:"difference between wan and sd wan",vol:30,from:23,to:1,d:22},{kw:"sd wan software defined wan",vol:20,from:23,to:1,d:22},{kw:"sd wan connectivity",vol:30,from:22,to:1,d:21},{kw:"sd wan what is it",vol:30,from:22,to:1,d:21},{kw:"sd wan explained",vol:720,from:21,to:1,d:20},{kw:"sd wan definition",vol:390,from:21,to:1,d:20},{kw:"software defined wide area network",vol:260,from:21,to:1,d:20},{kw:"sdwan explained",vol:40,from:21,to:1,d:20},{kw:"sd wan lte",vol:70,from:19,to:1,d:18},{kw:"what is sd wan and how does it work",vol:30,from:19,to:1,d:18},{kw:"sd wan access",vol:30,from:27,to:10,d:17},{kw:"wan",vol:33100,from:21,to:7,d:14},{kw:"difference between sdn and sd wan",vol:50,from:78,to:66,d:12},{kw:"wan cost",vol:50,from:22,to:15,d:7},{kw:"sd wan technology",vol:390,from:22,to:16,d:6},{kw:"sd wan security features",vol:110,from:5,to:1,d:4},{kw:"sd wan pricing",vol:170,from:4,to:1,d:3},{kw:"sd wan pricing model",vol:40,from:4,to:1,d:3},{kw:"wan definition",vol:6600,from:23,to:22,d:1},{kw:"sd wan price list",vol:20,from:9,to:8,d:1},{kw:"sdwan",vol:6600,from:1,to:1,d:0},{kw:"managed sd wan",vol:1000,from:1,to:1,d:0},{kw:"sd wan vs mpls",vol:880,from:1,to:1,d:0},{kw:"sd wan benefits",vol:480,from:1,to:1,d:0},{kw:"benefits of sd wan",vol:260,from:1,to:1,d:0},{kw:"wan aggregation",vol:260,from:1,to:1,d:0},{kw:"sd wan router",vol:260,from:0,to:0,d:0},{kw:"sd wan cost",vol:210,from:3,to:3,d:0},{kw:"managed service sd wan",vol:210,from:3,to:3,d:0},{kw:"what is managed sd wan",vol:140,from:1,to:1,d:0},{kw:"what is wan aggregation",vol:110,from:1,to:1,d:0},{kw:"mpls to sd wan",vol:90,from:1,to:1,d:0},{kw:"wan security issues",vol:90,from:1,to:1,d:0},{kw:"diy vs managed sd wan",vol:70,from:1,to:1,d:0},{kw:"sd wan cost savings",vol:70,from:1,to:1,d:0},{kw:"sd wan appliances",vol:50,from:0,to:0,d:0},{kw:"sd wan security concerns",vol:50,from:1,to:1,d:0},{kw:"diy sd wan",vol:50,from:1,to:1,d:0},{kw:"why is sd wan important",vol:50,from:1,to:1,d:0},{kw:"wan sd wan",vol:40,from:1,to:1,d:0},{kw:"sd wan price comparison",vol:30,from:1,to:1,d:0},{kw:"sd wan as a service pricing",vol:30,from:1,to:1,d:0},{kw:"sd wan aggregation",vol:30,from:1,to:1,d:0},{kw:"sd wan vs firewall",vol:30,from:1,to:1,d:0},{kw:"sd wan cost calculator",vol:20,from:1,to:1,d:0},{kw:"sdn sd wan",vol:20,from:1,to:1,d:0},{kw:"sdn wan solutions",vol:20,from:1,to:1,d:0},{kw:"sd-wan aggregation",vol:20,from:1,to:1,d:0},{kw:"sd wan enterprise edition",vol:20,from:1,to:1,d:0},{kw:"wide area network",vol:2900,from:19,to:0,d:-99},{kw:"what is sd-wan",vol:2400,from:27,to:0,d:-99},{kw:"sd wan meaning",vol:1300,from:1,to:0,d:-99},{kw:"sd wan providers",vol:590,from:23,to:0,d:-99},{kw:"sd wan appliance",vol:210,from:23,to:0,d:-99},{kw:"sdn in the wan",vol:140,from:1,to:0,d:-99},{kw:"wan providers",vol:110,from:28,to:0,d:-99},{kw:"define sd wan",vol:70,from:45,to:0,d:-99},{kw:"sd wan capabilities",vol:40,from:18,to:0,d:-99},{kw:"sd wan software defined wide area network",vol:30,from:1,to:0,d:-99},{kw:"sd wan data center",vol:30,from:26,to:0,d:-99},{kw:"sd wan brands",vol:30,from:19,to:0,d:-99},{kw:"sd wan ready",vol:20,from:25,to:0,d:-99},{kw:"sd wan features comparison",vol:20,from:19,to:0,d:-99},{kw:"sd wan over mpls",vol:170,from:1,to:48,d:-47},{kw:"mpls vs hybrid wan",vol:40,from:1,to:48,d:-47},{kw:"what is the difference between wan and mpls",vol:30,from:1,to:46,d:-45},{kw:"sd wan solutions",vol:1600,from:1,to:39,d:-38},{kw:"sd wan vs vpls",vol:30,from:1,to:38,d:-37},{kw:"sd wan managed services",vol:880,from:21,to:49,d:-28},{kw:"sd wan replace mpls",vol:40,from:9,to:36,d:-27},{kw:"why use sd wan",vol:30,from:1,to:28,d:-27},{kw:"sd wan requirements",vol:90,from:22,to:47,d:-25},{kw:"managed sd wan solutions",vol:480,from:1,to:23,d:-22},{kw:"sdn wan vs mpls",vol:30,from:1,to:23,d:-22},{kw:"sd wan vs mpls cost comparison",vol:90,from:1,to:21,d:-20},{kw:"sd wan with mpls",vol:90,from:1,to:17,d:-16},{kw:"sd wan security issues",vol:40,from:1,to:15,d:-14},{kw:"what is wan",vol:2900,from:1,to:13,d:-12},{kw:"is sd wan better than mpls",vol:90,from:1,to:13,d:-12},{kw:"sd wan vs. mpls",vol:30,from:1,to:12,d:-11},{kw:"sd-wan",vol:6600,from:1,to:9,d:-8},{kw:"sd wan comparison",vol:110,from:1,to:6,d:-5},{kw:"sd wan",vol:6600,from:1,to:4,d:-3}],
    MOFU: [{kw:"sd wan security",vol:720,from:1,to:1,d:0},{kw:"fully managed sd wan",vol:320,from:1,to:1,d:0},{kw:"sd wan advantages",vol:210,from:1,to:1,d:0},{kw:"best sd wan providers",vol:90,from:0,to:0,d:0},{kw:"best sd wan vendors",vol:90,from:0,to:0,d:0},{kw:"advantages of sd wan",vol:70,from:1,to:1,d:0},{kw:"wan security measures",vol:70,from:1,to:1,d:0},{kw:"sd wan visibility",vol:70,from:0,to:0,d:0},{kw:"wan security risks",vol:70,from:1,to:1,d:0},{kw:"sd wan application performance",vol:70,from:1,to:1,d:0},{kw:"leading sd wan vendors",vol:50,from:0,to:0,d:0},{kw:"sd wan bandwidth",vol:40,from:1,to:1,d:0},{kw:"sd wan solutions with dynamic routing",vol:30,from:1,to:1,d:0},{kw:"sd wan fec",vol:20,from:1,to:1,d:0},{kw:"sd wan security measures",vol:10,from:1,to:1,d:0},{kw:"sd wan vendors",vol:390,from:22,to:0,d:-99},{kw:"sd wan automation",vol:70,from:35,to:0,d:-99},{kw:"cloud sd wan",vol:140,from:4,to:27,d:-23},{kw:"cloud managed sd wan",vol:110,from:39,to:61,d:-22},{kw:"business sd wan",vol:140,from:5,to:20,d:-15},{kw:"sd wan security measure",vol:20,from:1,to:15,d:-14},{kw:"sd wan leaders",vol:90,from:7,to:9,d:-2}],
    BOFU: [{kw:"sd wan companies",vol:210,from:0,to:10,d:99},{kw:"best sd wan",vol:90,from:0,to:1,d:99},{kw:"sd wan for small business",vol:170,from:1,to:1,d:0},{kw:"top sd wan providers",vol:110,from:0,to:0,d:0},{kw:"top sd wan vendors",vol:70,from:0,to:0,d:0},{kw:"small business wan",vol:30,from:1,to:1,d:0},{kw:"sd wan and cloud",vol:20,from:1,to:1,d:0},{kw:"sd wan vendors comparison",vol:90,from:78,to:0,d:-99},{kw:"sd wan hardware vendors",vol:30,from:1,to:25,d:-24},{kw:"sd wan multi cloud",vol:30,from:3,to:22,d:-19}],
  },
  'AI Cybersecurity': {
    TOFU: [{kw:"how can generative ai be used in cybersecurity",vol:880,from:0,to:12,d:99},{kw:"ai security threats",vol:320,from:30,to:1,d:29},{kw:"ai security risk",vol:320,from:31,to:5,d:26},{kw:"what is aiops",vol:1900,from:27,to:6,d:21},{kw:"AI security",vol:6600,from:21,to:12,d:9},{kw:"deepfakes meaning",vol:1000,from:19,to:17,d:2},{kw:"ai governance",vol:8100,from:0,to:0,d:0},{kw:"ai cybersecurity",vol:4400,from:1,to:1,d:0},{kw:"frontier ai",vol:3600,from:0,to:0,d:0},{kw:"ai governance framework",vol:2900,from:0,to:0,d:0},{kw:"Generative ai security",vol:720,from:19,to:19,d:0},{kw:"what is ai security",vol:720,from:1,to:1,d:0},{kw:"ai adoption by industry",vol:260,from:0,to:0,d:0},{kw:"ai adoption statistics",vol:260,from:0,to:0,d:0},{kw:"artificial intelligence risk management",vol:140,from:0,to:0,d:0},{kw:"ai adoption rate",vol:140,from:0,to:0,d:0},{kw:"what is ai risk management",vol:50,from:0,to:0,d:0},{kw:"what is ai in cybersecurity",vol:20,from:1,to:1,d:0},{kw:"how ai security works",vol:0,from:1,to:1,d:0},{kw:"what industries benefit most from ai adoption",vol:0,from:0,to:0,d:0},{kw:"what frameworks guide successful ai adoption",vol:0,from:0,to:0,d:0},{kw:"aiops",vol:5400,from:36,to:0,d:-99},{kw:"ai adoption",vol:2400,from:21,to:0,d:-99},{kw:"ai cybersecurity risks",vol:1600,from:22,to:0,d:-99},{kw:"ai red teaming",vol:880,from:21,to:0,d:-99},{kw:"ai security definition",vol:720,from:26,to:0,d:-99},{kw:"how do deepfakes work",vol:720,from:30,to:0,d:-99},{kw:"ai prompt injection",vol:590,from:71,to:0,d:-99},{kw:"ai cybersecurity threats",vol:480,from:21,to:0,d:-99},{kw:"ai cybersecurity incidents",vol:140,from:37,to:0,d:-99},{kw:"aiops definition",vol:140,from:47,to:0,d:-99},{kw:"aiops meaning",vol:140,from:31,to:0,d:-99},{kw:"risks of ai in cybersecurity",vol:110,from:21,to:0,d:-99},{kw:"what is ai adoption",vol:90,from:1,to:0,d:-99},{kw:"what does aiops stand for",vol:50,from:21,to:0,d:-99},{kw:"what are aiops",vol:50,from:1,to:0,d:-99},{kw:"ai security examples",vol:40,from:1,to:0,d:-99},{kw:"deepfake ai examples",vol:0,from:20,to:0,d:-99},{kw:"agentic ai security",vol:1000,from:22,to:62,d:-40},{kw:"what are ai data centers",vol:1000,from:22,to:50,d:-28},{kw:"deepfake ai",vol:5400,from:3,to:28,d:-25},{kw:"artificial intelligence data center",vol:480,from:28,to:53,d:-25},{kw:"what is deepfake ai",vol:70,from:1,to:26,d:-25},{kw:"AI in cybersecurity",vol:22200,from:1,to:22,d:-21},{kw:"what is an ai data center",vol:2400,from:24,to:36,d:-12},{kw:"cybersecurity and ai",vol:1000,from:1,to:13,d:-12},{kw:"ai deepfakes",vol:2400,from:1,to:10,d:-9},{kw:"Artificial intelligence in cybersecurity",vol:390,from:1,to:8,d:-7},{kw:"what does deepfake mean",vol:720,from:15,to:21,d:-6},{kw:"ai data center",vol:5400,from:29,to:34,d:-5},{kw:"role of ai in cybersecurity",vol:260,from:1,to:4,d:-3}],
    MOFU: [{kw:"aiops network",vol:70,from:22,to:1,d:21},{kw:"ai powered security",vol:110,from:24,to:4,d:20},{kw:"ai driven security",vol:210,from:30,to:16,d:14},{kw:"ai security monitoring",vol:260,from:20,to:10,d:10},{kw:"ai in risk management",vol:3600,from:0,to:0,d:0},{kw:"ai risk management",vol:3600,from:0,to:0,d:0},{kw:"ai risk management framework",vol:1300,from:0,to:0,d:0},{kw:"ai risk assessment",vol:1300,from:0,to:0,d:0},{kw:"ai adoption framework",vol:1000,from:0,to:0,d:0},{kw:"ai operations",vol:880,from:0,to:0,d:0},{kw:"artificial intelligence security",vol:720,from:1,to:1,d:0},{kw:"enterprise ai adoption",vol:720,from:0,to:0,d:0},{kw:"ai adoption challenges",vol:720,from:0,to:0,d:0},{kw:"ai siem",vol:390,from:0,to:0,d:0},{kw:"ai security best practices",vol:390,from:0,to:0,d:0},{kw:"artificial intelligence for it operations",vol:390,from:1,to:1,d:0},{kw:"artificial intelligence risk management framework",vol:320,from:0,to:0,d:0},{kw:"ai and risk management",vol:260,from:0,to:0,d:0},{kw:"ai for risk management",vol:260,from:0,to:0,d:0},{kw:"preparing for ai adoption",vol:210,from:0,to:0,d:0},{kw:"strategic ai adoption",vol:170,from:0,to:0,d:0},{kw:"ai adoption in healthcare",vol:170,from:0,to:0,d:0},{kw:"ai security frameworks",vol:140,from:0,to:0,d:0},{kw:"ai secops",vol:110,from:0,to:0,d:0},{kw:"ai based security system",vol:90,from:1,to:1,d:0},{kw:"aiops capabilities",vol:90,from:0,to:0,d:0},{kw:"ai model risk management",vol:90,from:0,to:0,d:0},{kw:"enterprise ai adoption trends",vol:90,from:0,to:0,d:0},{kw:"ai impact on data centers",vol:70,from:0,to:0,d:0},{kw:"aiops trends",vol:70,from:0,to:0,d:0},{kw:"ai adoption in financial services",vol:70,from:0,to:0,d:0},{kw:"enterprise ai adoption challenges",vol:50,from:0,to:0,d:0},{kw:"ai security challenges",vol:40,from:1,to:1,d:0},{kw:"ai and machine learning for risk management",vol:40,from:0,to:0,d:0},{kw:"ai data center trends",vol:30,from:0,to:0,d:0},{kw:"ai security benefits",vol:20,from:1,to:1,d:0},{kw:"ai security for enterprise",vol:20,from:0,to:0,d:0},{kw:"ai cybersecurity applications",vol:0,from:1,to:1,d:0},{kw:"data center challenges in ai",vol:0,from:0,to:0,d:0},{kw:"deepfake ai best practices",vol:0,from:0,to:0,d:0},{kw:"generative ai in cybersecurity",vol:480,from:1,to:0,d:-99},{kw:"ai adoption strategy",vol:480,from:21,to:0,d:-99},{kw:"generative ai adoption",vol:210,from:83,to:0,d:-99},{kw:"generative ai for cybersecurity",vol:170,from:1,to:0,d:-99},{kw:"aiops monitoring",vol:140,from:25,to:0,d:-99},{kw:"enterprise aiops",vol:110,from:51,to:0,d:-99},{kw:"aiops framework",vol:90,from:34,to:0,d:-99},{kw:"aiops networking",vol:50,from:22,to:0,d:-99},{kw:"benefits of ai data center",vol:40,from:1,to:0,d:-99},{kw:"ai security use case",vol:0,from:24,to:0,d:-99},{kw:"deepfake ai challenges",vol:0,from:30,to:0,d:-99},{kw:"deepfake ai risks",vol:0,from:20,to:0,d:-99},{kw:"adoption of ai for cybersecurity",vol:70,from:1,to:34,d:-33},{kw:"deepfake ai technology",vol:20,from:1,to:29,d:-28},{kw:"ai automation in cybersecurity",vol:50,from:4,to:24,d:-20},{kw:"ai data center architecture",vol:110,from:22,to:40,d:-18},{kw:"ai security systems",vol:390,from:1,to:15,d:-14},{kw:"ai based security",vol:70,from:1,to:10,d:-9},{kw:"deepfake attacks",vol:90,from:1,to:9,d:-8},{kw:"ai powered cybersecurity",vol:210,from:1,to:8,d:-7},{kw:"ai for cybersecurity",vol:880,from:1,to:6,d:-5}],
    BOFU: [{kw:"ai security services",vol:90,from:32,to:1,d:31},{kw:"ai security providers",vol:20,from:30,to:1,d:29},{kw:"best ai security companies",vol:20,from:26,to:6,d:20},{kw:"ai cybersecurity software",vol:210,from:20,to:7,d:13},{kw:"what companies provide ai security platforms",vol:0,from:16,to:12,d:4},{kw:"list of ai cybersecurity tools",vol:2400,from:0,to:0,d:0},{kw:"aiops tools",vol:1900,from:0,to:0,d:0},{kw:"ai security solutions",vol:1600,from:0,to:0,d:0},{kw:"aiops platforms",vol:1300,from:0,to:0,d:0},{kw:"ai cybersecurity certification",vol:590,from:0,to:0,d:0},{kw:"ai security software",vol:590,from:0,to:0,d:0},{kw:"aiops vendors",vol:210,from:0,to:0,d:0},{kw:"gen ai security solutions",vol:0,from:0,to:0,d:0},{kw:"gen ai security platform",vol:0,from:0,to:0,d:0},{kw:"ai cybersecurity tools",vol:2400,from:25,to:0,d:-99},{kw:"ai cybersecurity solutions",vol:880,from:1,to:0,d:-99},{kw:"aiops software",vol:590,from:25,to:0,d:-99},{kw:"ai cyber security companies",vol:170,from:30,to:0,d:-99},{kw:"ai cybersecurity providers",vol:10,from:26,to:0,d:-99},{kw:"top ai cybersecurity vendors",vol:10,from:24,to:0,d:-99},{kw:"ai security vendor",vol:0,from:69,to:0,d:-99},{kw:"which are the top ai security companies",vol:0,from:23,to:0,d:-99},{kw:"ai security platfrom",vol:0,from:24,to:0,d:-99},{kw:"ai security companies",vol:720,from:13,to:21,d:-8}],
  },
  'OT Security': {
    TOFU: [{kw:"iot and ot security",vol:40,from:28,to:1,d:27},{kw:"iot/ot security",vol:70,from:24,to:1,d:23},{kw:"ot security standards",vol:90,from:28,to:7,d:21},{kw:"ot security framework",vol:70,from:23,to:11,d:12},{kw:"ics/ot",vol:140,from:55,to:44,d:11},{kw:"operational technology cyber security",vol:390,from:27,to:18,d:9},{kw:"ot security monitoring",vol:110,from:21,to:19,d:2},{kw:"iot security",vol:5400,from:1,to:1,d:0},{kw:"ot security tools",vol:170,from:1,to:1,d:0},{kw:"securing ot networks",vol:70,from:1,to:1,d:0},{kw:"manufacturing ot security",vol:50,from:1,to:1,d:0},{kw:"ot vulnerabilities",vol:140,from:19,to:0,d:-99},{kw:"cyber security for operational technology",vol:40,from:21,to:0,d:-99},{kw:"ot cybersecurity",vol:1600,from:1,to:50,d:-49}],
    MOFU: [{kw:"operational technology networks",vol:50,from:21,to:1,d:20},{kw:"what is ot in cybersecurity",vol:90,from:20,to:1,d:19},{kw:"operational technology network",vol:40,from:18,to:1,d:17},{kw:"ot devices",vol:390,from:20,to:8,d:12},{kw:"what is operational technology",vol:720,from:23,to:12,d:11},{kw:"what is ot cybersecurity",vol:140,from:30,to:23,d:7},{kw:"ot networking",vol:90,from:20,to:17,d:3},{kw:"ot security meaning",vol:390,from:1,to:1,d:0},{kw:"ot infrastructure",vol:140,from:1,to:1,d:0},{kw:"ot/ics cybersecurity",vol:70,from:0,to:0,d:0},{kw:"what does ot stand for in cyber security",vol:40,from:1,to:1,d:0},{kw:"ot it security",vol:30,from:1,to:1,d:0},{kw:"operational technology definition",vol:140,from:19,to:0,d:-99},{kw:"ot security",vol:3600,from:1,to:44,d:-43},{kw:"ot network architecture",vol:90,from:1,to:32,d:-31},{kw:"ot environment",vol:390,from:1,to:22,d:-21},{kw:"operational technology examples",vol:70,from:1,to:20,d:-19},{kw:"ot technology",vol:480,from:1,to:11,d:-10},{kw:"ot network security",vol:390,from:1,to:11,d:-10},{kw:"ot cyber security framework",vol:70,from:1,to:9,d:-8},{kw:"what is ot security",vol:1000,from:1,to:7,d:-6},{kw:"industrial ot cybersecurity",vol:70,from:22,to:24,d:-2},{kw:"operational technology security",vol:1000,from:9,to:10,d:-1},{kw:"ot security architecture",vol:50,from:1,to:2,d:-1}],
    BOFU: [{kw:"ot security company",vol:140,from:30,to:8,d:22},{kw:"ot cyber security companies",vol:140,from:32,to:0,d:-99},{kw:"best ot security companies",vol:70,from:82,to:0,d:-99},{kw:"ot security solutions",vol:480,from:1,to:28,d:-27},{kw:"ot security companies",vol:210,from:1,to:24,d:-23},{kw:"ot security assessment",vol:90,from:1,to:9,d:-8},{kw:"best ot security for critical infrastructure",vol:140,from:19,to:24,d:-5},{kw:"ot cybersecurity vendors",vol:90,from:10,to:12,d:-2}],
  },
  'Quantum Security': {
    TOFU: [{kw:"quantum encryption",vol:2900,from:80,to:10,d:70},{kw:"quantum safe encryption",vol:390,from:53,to:14,d:39},{kw:"q-day",vol:720,from:27,to:1,d:26},{kw:"quantum readiness",vol:110,from:60,to:37,d:23},{kw:"what is q-day",vol:30,from:25,to:3,d:22},{kw:"harvest now decrypt later",vol:210,from:20,to:16,d:4},{kw:"quantum computing",vol:74000,from:0,to:0,d:0},{kw:"quantum key distribution",vol:1000,from:0,to:0,d:0},{kw:"quantum day",vol:480,from:0,to:0,d:0},{kw:"NIST PQC standards",vol:70,from:0,to:0,d:0},{kw:"what is QKD",vol:40,from:0,to:0,d:0},{kw:"post quantum readiness",vol:20,from:0,to:0,d:0},{kw:"Quantum-Safe Security",vol:10,from:1,to:1,d:0},{kw:"quantum cryptography",vol:18100,from:43,to:0,d:-99},{kw:"post-quantum cryptography",vol:8100,from:31,to:0,d:-99},{kw:"PQC",vol:1900,from:26,to:0,d:-99},{kw:"QKD",vol:880,from:19,to:0,d:-99},{kw:"what is PQC",vol:170,from:50,to:0,d:-99},{kw:"Cryptographic Agility",vol:140,from:1,to:0,d:-99},{kw:"Crypto-Agility",vol:70,from:1,to:0,d:-99},{kw:"Shor's and Grover's Algorithms",vol:20,from:18,to:0,d:-99},{kw:"what is quatum security",vol:0,from:1,to:0,d:-99},{kw:"quantum computing security",vol:170,from:1,to:32,d:-31},{kw:"quantum security solutions",vol:40,from:1,to:25,d:-24},{kw:"quantum security",vol:880,from:20,to:22,d:-2},{kw:"HNDL",vol:1000,from:1,to:2,d:-1},{kw:"what is HNDL",vol:20,from:3,to:4,d:-1}],
    MOFU: [{kw:"Quantum-Risk Assessment",vol:20,from:18,to:0,d:-99}],
    BOFU: [],
  },
  'SASE': {
    TOFU: [{kw:"What Is Sse",vol:1900,from:0,to:24,d:99},{kw:"How Does Sase Work",vol:50,from:19,to:1,d:18},{kw:"Sse",vol:14800,from:26,to:10,d:16},{kw:"Sase Meaning",vol:4400,from:6,to:1,d:5},{kw:"Sase",vol:14800,from:2,to:2,d:0},{kw:"Secure Access Service Edge",vol:2900,from:1,to:1,d:0},{kw:"Security Service Edge",vol:1600,from:1,to:1,d:0},{kw:"Sase Architecture",vol:1300,from:1,to:1,d:0},{kw:"Sase Vs Sse",vol:1000,from:1,to:1,d:0},{kw:"Sase Benefits",vol:720,from:1,to:1,d:0},{kw:"Secure Access Service Edge SASE",vol:480,from:1,to:1,d:0},{kw:"Sase Providers",vol:480,from:1,to:1,d:0},{kw:"Sase Vs Casb",vol:390,from:6,to:6,d:0},{kw:"Sase Provider",vol:320,from:1,to:1,d:0},{kw:"Sase Vendor",vol:320,from:1,to:1,d:0},{kw:"Sase Vs Ztna",vol:170,from:1,to:1,d:0},{kw:"Sase Vs Vpn",vol:170,from:1,to:1,d:0},{kw:"Sase Service Provider",vol:30,from:1,to:1,d:0},{kw:"Sase Network Security",vol:260,from:1,to:36,d:-35},{kw:"Sase Definition",vol:1000,from:1,to:22,d:-21},{kw:"Sase Solutions",vol:1900,from:1,to:18,d:-17},{kw:"Sase Network",vol:320,from:1,to:17,d:-16},{kw:"Sd-Wan Vs Sase",vol:90,from:1,to:14,d:-13},{kw:"What Is Sase",vol:3600,from:1,to:13,d:-12},{kw:"Sase Services",vol:390,from:1,to:13,d:-12},{kw:"Sase Platform",vol:480,from:1,to:12,d:-11}],
    MOFU: [{kw:"Sovereign Sase",vol:40,from:1,to:1,d:0},{kw:"Ai Sase",vol:40,from:1,to:19,d:-18}],
    BOFU: [{kw:"Single Vendor Sase",vol:170,from:1,to:1,d:0},{kw:"Ai Powered Sase",vol:30,from:8,to:10,d:-2}],
  },
  'Cloud Security': {
    TOFU: [{kw:"what is cloud infrastructure",vol:5400,from:0,to:18,d:99},{kw:"cloud security best practices",vol:1900,from:0,to:23,d:99},{kw:"cloud security best practices",vol:1900,from:0,to:23,d:99},{kw:"cloud security architecture",vol:1900,from:0,to:20,d:99},{kw:"cloud security best practices",vol:1900,from:0,to:23,d:99},{kw:"cloud security challenges",vol:1600,from:0,to:19,d:99},{kw:"what is cloud security posture management",vol:590,from:0,to:14,d:99},{kw:"cloud threat detection",vol:390,from:0,to:1,d:99},{kw:"cloud native application security",vol:210,from:0,to:11,d:99},{kw:"cloud infrastructure components",vol:90,from:0,to:14,d:99},{kw:"cloud infrastructure architecture",vol:70,from:0,to:24,d:99},{kw:"cloud network security architecture",vol:40,from:0,to:4,d:99},{kw:"cloud application protection",vol:30,from:0,to:23,d:99},{kw:"cloud infrastructure types",vol:10,from:0,to:6,d:99},{kw:"cwpp benefits",vol:0,from:0,to:1,d:99},{kw:"cloud workload threat detection",vol:0,from:0,to:25,d:99},{kw:"cloud security for applications",vol:0,from:60,to:23,d:37},{kw:"cloud security strategy",vol:1900,from:34,to:9,d:25},{kw:"what is cloud network security",vol:70,from:24,to:5,d:19},{kw:"cloud infrastructure",vol:3600,from:16,to:1,d:15},{kw:"cloud network security risks",vol:0,from:9,to:1,d:8},{kw:"public cloud security threats",vol:0,from:7,to:1,d:6},{kw:"cloud computing encryption",vol:50,from:6,to:1,d:5},{kw:"cloud workload protection platform defined",vol:0,from:5,to:1,d:4},{kw:"CWPP",vol:2400,from:17,to:14,d:3},{kw:"public cloud security challenges",vol:20,from:4,to:1,d:3},{kw:"cloud security",vol:9900,from:24,to:22,d:2},{kw:"cspm meaning",vol:480,from:15,to:13,d:2},{kw:"CSPM",vol:5400,from:1,to:1,d:0},{kw:"cnapp",vol:5400,from:1,to:1,d:0},{kw:"cloud security posture management",vol:4400,from:13,to:13,d:0},{kw:"cloud infrastructure security",vol:2400,from:10,to:10,d:0},{kw:"cloud computing security",vol:1900,from:1,to:1,d:0},{kw:"cloud data security",vol:1900,from:14,to:14,d:0},{kw:"cloud workload protection",vol:1600,from:1,to:1,d:0},{kw:"cloud security risks",vol:1300,from:1,to:1,d:0},{kw:"cloud security risks",vol:1300,from:1,to:1,d:0},{kw:"cloud security risks",vol:1300,from:1,to:1,d:0},{kw:"cloud detection and response",vol:1000,from:1,to:1,d:0},{kw:"cloud security monitoring",vol:1000,from:27,to:27,d:0},{kw:"cloud security framework",vol:720,from:0,to:0,d:0},{kw:"cloud encryption",vol:720,from:1,to:1,d:0},{kw:"cloud incident response",vol:720,from:0,to:0,d:0},{kw:"cloud app security",vol:590,from:1,to:1,d:0},{kw:"public cloud security",vol:390,from:1,to:1,d:0},{kw:"cloud security checklist",vol:320,from:0,to:0,d:0},{kw:"cloud firewall management",vol:90,from:1,to:1,d:0},{kw:"cloud security risk management",vol:90,from:43,to:43,d:0},{kw:"cloud network security best practices",vol:70,from:0,to:0,d:0},{kw:"what is a cloud firewall",vol:70,from:1,to:1,d:0},{kw:"cnapp components",vol:40,from:0,to:0,d:0},{kw:"firewall cloud security",vol:40,from:1,to:1,d:0},{kw:"public cloud security issues",vol:40,from:1,to:1,d:0},{kw:"CSPM best practices",vol:0,from:0,to:0,d:0},{kw:"CSPM benefits",vol:0,from:0,to:0,d:0},{kw:"cspm defined",vol:0,from:0,to:0,d:0},{kw:"CWPP best practices",vol:0,from:0,to:0,d:0},{kw:"public cloud security measures",vol:0,from:1,to:1,d:0},{kw:"cloud security tool types",vol:0,from:1,to:1,d:0},{kw:"cloud-native threat detection",vol:0,from:0,to:0,d:0},{kw:"cloud detection and response benefits",vol:0,from:0,to:0,d:0},{kw:"cloud security recommendations",vol:30,from:1,to:0,d:-99},{kw:"cloud security threat detection",vol:30,from:31,to:0,d:-99},{kw:"cloud application security risks",vol:0,from:12,to:0,d:-99},{kw:"cloud workload protection platform benefits",vol:0,from:3,to:0,d:-99},{kw:"what is CSPM",vol:1000,from:8,to:47,d:-39},{kw:"CDR security",vol:260,from:1,to:33,d:-32},{kw:"cwpp definition",vol:20,from:1,to:32,d:-31},{kw:"how to improve cloud security",vol:50,from:3,to:29,d:-26},{kw:"cloud application security best practices",vol:320,from:1,to:22,d:-21},{kw:"cloud security benefits",vol:720,from:1,to:21,d:-20},{kw:"cloud security benefits",vol:720,from:1,to:21,d:-20},{kw:"cnapp security",vol:720,from:1,to:21,d:-20},{kw:"CWPP meaning",vol:140,from:1,to:20,d:-19},{kw:"cloud network security",vol:2400,from:37,to:55,d:-18},{kw:"cloud workload security",vol:480,from:1,to:19,d:-18},{kw:"cloud based network security",vol:140,from:10,to:28,d:-18},{kw:"application security on cloud",vol:50,from:1,to:19,d:-18},{kw:"cloud security strategies",vol:320,from:3,to:19,d:-16},{kw:"cloud application security",vol:1600,from:1,to:16,d:-15},{kw:"cnapp cloud security",vol:110,from:1,to:16,d:-15},{kw:"cloud security measures",vol:70,from:1,to:16,d:-15},{kw:"cwpp features",vol:0,from:5,to:20,d:-15},{kw:"cloud security tips",vol:823000,from:1,to:13,d:-12},{kw:"cloud security types",vol:50,from:6,to:18,d:-12},{kw:"cloud security controls",vol:720,from:27,to:37,d:-10},{kw:"cloud native application protection platform",vol:1000,from:1,to:9,d:-8},{kw:"cloud data encryption",vol:170,from:1,to:9,d:-8},{kw:"cloud threat detection and response",vol:70,from:1,to:9,d:-8},{kw:"what does cnapp stand for",vol:70,from:1,to:8,d:-7},{kw:"public cloud security risks",vol:70,from:1,to:8,d:-7},{kw:"cloud detection and response capabilities",vol:0,from:15,to:22,d:-7},{kw:"cloud security definition",vol:480,from:5,to:11,d:-6},{kw:"cloud network protection",vol:10,from:24,to:30,d:-6},{kw:"what is cnapp",vol:1300,from:1,to:6,d:-5},{kw:"what is cloud security",vol:1600,from:19,to:23,d:-4},{kw:"cnapp meaning",vol:720,from:1,to:5,d:-4},{kw:"what is CWPP",vol:260,from:1,to:5,d:-4},{kw:"cloud based encryption",vol:20,from:1,to:5,d:-4},{kw:"cnapp definition",vol:90,from:1,to:4,d:-3},{kw:"cloud security meaning",vol:20,from:6,to:8,d:-2},{kw:"cloud network security challenges",vol:0,from:14,to:16,d:-2}],
    MOFU: [{kw:"CSPM tools",vol:1300,from:0,to:9,d:99},{kw:"CSPM vs CWPP",vol:260,from:0,to:21,d:99},{kw:"cloud security posture management solutions",vol:140,from:0,to:29,d:99},{kw:"cloud application security solutions",vol:70,from:0,to:1,d:99},{kw:"CWPP tools",vol:50,from:0,to:29,d:99},{kw:"cloud encryption solutions",vol:50,from:0,to:6,d:99},{kw:"cloud security tools list",vol:20,from:0,to:1,d:99},{kw:"CWPP solutions",vol:30,from:2,to:1,d:1},{kw:"cloud security solutions",vol:4400,from:12,to:12,d:0},{kw:"cloud security solutions",vol:4400,from:12,to:12,d:0},{kw:"cloud security tools",vol:2400,from:1,to:1,d:0},{kw:"cloud security tools",vol:2400,from:1,to:1,d:0},{kw:"cloud security posture management tools",vol:1900,from:10,to:10,d:0},{kw:"cloud firewall",vol:1900,from:1,to:1,d:0},{kw:"cloud security posture management tools",vol:1900,from:10,to:10,d:0},{kw:"cloud infrastructure services",vol:1600,from:1,to:1,d:0},{kw:"cloud workload protection platform",vol:1000,from:1,to:1,d:0},{kw:"cnapp vs cspm",vol:590,from:0,to:0,d:0},{kw:"cloud web application firewall",vol:480,from:0,to:0,d:0},{kw:"cloud based firewall",vol:480,from:1,to:1,d:0},{kw:"cloud managed firewall",vol:390,from:1,to:1,d:0},{kw:"cloud based web application firewall",vol:320,from:0,to:0,d:0},{kw:"cloud firewall solutions",vol:170,from:1,to:1,d:0},{kw:"web application firewall cloud",vol:90,from:0,to:0,d:0},{kw:"enterprise cloud security solutions",vol:70,from:1,to:1,d:0},{kw:"cloud application security tools",vol:40,from:0,to:0,d:0},{kw:"cloud encryption software",vol:40,from:0,to:0,d:0},{kw:"cloud network security tools",vol:20,from:1,to:1,d:0},{kw:"cloud detection and response solution",vol:20,from:0,to:0,d:0},{kw:"cloud detection and response tools",vol:10,from:0,to:0,d:0},{kw:"cloud detection and response platform",vol:10,from:0,to:0,d:0},{kw:"automated cloud threat response",vol:0,from:0,to:0,d:0},{kw:"cloud security software",vol:1000,from:1,to:56,d:-55},{kw:"cloud security platforms",vol:590,from:1,to:36,d:-35},{kw:"public cloud security solutions",vol:70,from:1,to:23,d:-22},{kw:"cnapp solutions",vol:320,from:1,to:21,d:-20},{kw:"cloud network security solutions",vol:20,from:18,to:37,d:-19},{kw:"cloud firewall service",vol:170,from:1,to:15,d:-14},{kw:"cloud security products",vol:720,from:1,to:14,d:-13},{kw:"cnapp tools",vol:720,from:1,to:12,d:-11},{kw:"CSPM solutions",vol:480,from:12,to:23,d:-11},{kw:"what is cloud workload protection platform",vol:40,from:1,to:10,d:-9},{kw:"cloud security monitoring tools",vol:170,from:1,to:9,d:-8},{kw:"cnapp platform",vol:70,from:5,to:13,d:-8},{kw:"cnapp platform",vol:70,from:5,to:13,d:-8},{kw:"cloud firewall services",vol:170,from:1,to:6,d:-5},{kw:"CWPP vs CSPM",vol:260,from:16,to:17,d:-1}],
    BOFU: [{kw:"cnapp vendors",vol:480,from:0,to:1,d:99},{kw:"what's the best cnapp for securing cloud apps",vol:10,from:0,to:3,d:99},{kw:"most recommended cnapp for cloud security",vol:10,from:0,to:4,d:99},{kw:"best cloud security tools",vol:50,from:5,to:1,d:4},{kw:"best cloud firewall",vol:30,from:1,to:1,d:0},{kw:"best cloud encryption",vol:20,from:0,to:0,d:0},{kw:"best cloud-native firewall for cloud security",vol:10,from:1,to:1,d:0},{kw:"cloud security vendors",vol:480,from:11,to:12,d:-1}],
  },
  'SecOps': {
    TOFU: [{kw:"soc",vol:40500,from:0,to:1,d:99},{kw:"SOAR",vol:33100,from:0,to:12,d:99},{kw:"SOC meaning",vol:4400,from:0,to:8,d:99},{kw:"what is soc",vol:3600,from:0,to:9,d:99},{kw:"SIEM meaning",vol:2400,from:0,to:23,d:99},{kw:"What is SOAR",vol:1900,from:0,to:2,d:99},{kw:"SOAR security",vol:1900,from:0,to:4,d:99},{kw:"security operations",vol:1600,from:0,to:18,d:99},{kw:"SIEM benefits",vol:260,from:0,to:16,d:99},{kw:"what is a security operations center",vol:210,from:0,to:24,d:99},{kw:"SOC in cybersecurity",vol:40,from:0,to:1,d:99},{kw:"secops best practices",vol:20,from:0,to:2,d:99},{kw:"reduce MTTR in SecOps",vol:0,from:0,to:1,d:99},{kw:"SECaaS use cases",vol:0,from:3,to:1,d:2},{kw:"SECaaS examples",vol:20,from:2,to:1,d:1},{kw:"soar meaning",vol:9900,from:0,to:0,d:0},{kw:"MTTR",vol:6600,from:0,to:0,d:0},{kw:"SOC team",vol:3600,from:0,to:0,d:0},{kw:"secops",vol:2400,from:1,to:1,d:0},{kw:"soar definition",vol:2400,from:0,to:0,d:0},{kw:"Security as a Service",vol:1600,from:17,to:17,d:0},{kw:"MTTD",vol:1300,from:0,to:0,d:0},{kw:"Security orchestration automation and response",vol:1000,from:0,to:0,d:0},{kw:"Cloud SIEM",vol:1000,from:0,to:0,d:0},{kw:"what is secops",vol:720,from:1,to:1,d:0},{kw:"SIEM use cases",vol:390,from:0,to:0,d:0},{kw:"CTEM framework",vol:320,from:0,to:0,d:0},{kw:"SOAR use cases",vol:210,from:0,to:0,d:0},{kw:"mean time to respond",vol:210,from:0,to:0,d:0},{kw:"SOC best practices",vol:110,from:0,to:0,d:0},{kw:"security operations management",vol:90,from:0,to:0,d:0},{kw:"secops definition",vol:70,from:1,to:1,d:0},{kw:"soc teams",vol:50,from:0,to:0,d:0},{kw:"SOAR benefits",vol:50,from:0,to:0,d:0},{kw:"SIEM threat detection",vol:50,from:0,to:0,d:0},{kw:"secops team",vol:40,from:1,to:1,d:0},{kw:"security operations team",vol:40,from:1,to:1,d:0},{kw:"security incident response metrics",vol:40,from:0,to:0,d:0},{kw:"Vulnerability exposure management",vol:30,from:0,to:0,d:0},{kw:"what is secaas",vol:20,from:1,to:1,d:0},{kw:"MTTR in cybersecurity",vol:20,from:0,to:0,d:0},{kw:"SecOps use cases",vol:0,from:26,to:26,d:0},{kw:"ai siem explained",vol:0,from:0,to:0,d:0},{kw:"security operations center",vol:3600,from:15,to:0,d:-99},{kw:"security operations center",vol:3600,from:15,to:0,d:-99},{kw:"Continuous threat exposure management",vol:1900,from:24,to:0,d:-99},{kw:"What is CTEM",vol:720,from:13,to:0,d:-99},{kw:"SOC efficiency",vol:40,from:1,to:0,d:-99},{kw:"security operations metrics",vol:140,from:1,to:62,d:-61},{kw:"SECaaS benefits",vol:10,from:10,to:42,d:-32},{kw:"how to reduce MTTR",vol:110,from:1,to:32,d:-31},{kw:"SIEM",vol:22200,from:15,to:40,d:-25},{kw:"CTEM",vol:2400,from:1,to:23,d:-22},{kw:"What is SIEM",vol:5400,from:18,to:31,d:-13},{kw:"Attack surface management",vol:2900,from:12,to:22,d:-10},{kw:"SECaaS",vol:590,from:1,to:11,d:-10},{kw:"SOAR playbooks",vol:140,from:1,to:11,d:-10},{kw:"How does SIEM work",vol:50,from:1,to:9,d:-8},{kw:"What is Security as a Service",vol:260,from:12,to:19,d:-7},{kw:"Security information and event management",vol:4400,from:14,to:20,d:-6},{kw:"SIEM security",vol:1300,from:27,to:32,d:-5},{kw:"Threat exposure management",vol:590,from:1,to:2,d:-1},{kw:"reduce MTTR",vol:110,from:1,to:2,d:-1},{kw:"Security playbooks",vol:20,from:14,to:15,d:-1}],
    MOFU: [{kw:"SIEM tools",vol:4400,from:0,to:15,d:99},{kw:"SOAR platform",vol:1300,from:0,to:1,d:99},{kw:"SOAR tools",vol:1300,from:0,to:15,d:99},{kw:"secops tools",vol:110,from:0,to:1,d:99},{kw:"secops tools",vol:110,from:0,to:1,d:99},{kw:"SOC performance",vol:50,from:0,to:3,d:99},{kw:"SOAR integration",vol:50,from:0,to:1,d:99},{kw:"secops solutions",vol:40,from:0,to:11,d:99},{kw:"secops vs soc",vol:30,from:0,to:29,d:99},{kw:"SECaaS solutions",vol:0,from:0,to:21,d:99},{kw:"SecOps automation steps",vol:0,from:49,to:1,d:48},{kw:"SOC services",vol:1900,from:0,to:0,d:0},{kw:"SOC as a service",vol:1900,from:1,to:1,d:0},{kw:"Security automation",vol:1600,from:0,to:0,d:0},{kw:"Security automation",vol:1600,from:0,to:0,d:0},{kw:"Incident response automation",vol:1300,from:0,to:0,d:0},{kw:"SIEM vs SOAR",vol:1300,from:0,to:0,d:0},{kw:"Incident response automation",vol:1300,from:0,to:0,d:0},{kw:"incident response automation",vol:1300,from:0,to:0,d:0},{kw:"SOAR vs SIEM",vol:1000,from:0,to:0,d:0},{kw:"ai siem",vol:720,from:0,to:0,d:0},{kw:"SOC tools",vol:590,from:0,to:0,d:0},{kw:"SOAR solutions",vol:590,from:0,to:0,d:0},{kw:"SOC automation",vol:480,from:0,to:0,d:0},{kw:"SOC vs NOC",vol:320,from:0,to:0,d:0},{kw:"Security orchestration",vol:320,from:0,to:0,d:0},{kw:"SIEM vs XDR",vol:320,from:0,to:0,d:0},{kw:"SIEM implementation",vol:210,from:0,to:0,d:0},{kw:"SOC automation tools",vol:210,from:0,to:0,d:0},{kw:"CTEM vs vulnerability management",vol:140,from:0,to:0,d:0},{kw:"Security operations automation",vol:110,from:0,to:0,d:0},{kw:"CTEM tools",vol:110,from:0,to:0,d:0},{kw:"MTTR vs MTTD",vol:110,from:0,to:0,d:0},{kw:"Security orchestration and automation",vol:70,from:0,to:0,d:0},{kw:"SOC automation platform",vol:50,from:0,to:0,d:0},{kw:"Ai siem tools",vol:40,from:0,to:0,d:0},{kw:"Automated threat detection and response",vol:30,from:1,to:1,d:0},{kw:"secops software",vol:30,from:1,to:1,d:0},{kw:"SOC workflow automation",vol:0,from:0,to:0,d:0},{kw:"track soc metrics",vol:0,from:0,to:0,d:0},{kw:"ai driven secops",vol:0,from:0,to:0,d:0},{kw:"What is SecOps automation",vol:0,from:2,to:2,d:0},{kw:"CTEM solutions",vol:110,from:1,to:0,d:-99},{kw:"SIEM solutions",vol:1600,from:1,to:36,d:-35},{kw:"SecOps automation",vol:140,from:13,to:25,d:-12},{kw:"SecOps automation",vol:140,from:13,to:25,d:-12},{kw:"soc metrics",vol:210,from:1,to:4,d:-3}],
    BOFU: [{kw:"Security as a Service providers",vol:590,from:12,to:1,d:11},{kw:"managed soc as a service",vol:170,from:1,to:1,d:0},{kw:"SECaaS providers",vol:20,from:1,to:1,d:0},{kw:"secops services",vol:20,from:8,to:56,d:-48}],
  },
};



const GL_PERIOD_PREV = 'Nov 22–Nov 28', GL_PERIOD_CUR = 'Nov 29–Dec 05';
const GL_SECTIONS: {title:string;icon:string;col:string;grp:'GSC'|'GA';wowPct:string;wowAbs:string;items:{label:string;href:string|null;prev:string;curr:string;chg:string;pct:string}[];total:{prev:string;curr:string;chg:string;pct:string};intlFor?:string}[] = 
[
 {
  "title": "Branded Traffic (GSC) — Top Losing URLs",
  "icon": "📈",
  "col": "URL",
  "grp": "GSC",
  "wowPct": "-59.58%",
  "wowAbs": "-66,338",
  "items": [
   {
    "label": "fortinet.com/support/product-downloads",
    "href": "https://www.fortinet.com/support/product-downloads",
    "prev": "28,009",
    "curr": "4,775",
    "chg": "-23,234",
    "pct": "-83.0%"
   },
   {
    "label": "fortinet.com/support/product-downloads?tab=trials",
    "href": "https://www.fortinet.com/support/product-downloads?tab=trials",
    "prev": "6,237",
    "curr": "1,316",
    "chg": "-4,921",
    "pct": "-78.9%"
   },
   {
    "label": "fortinet.com/",
    "href": "https://www.fortinet.com/",
    "prev": "4,704",
    "curr": "103",
    "chg": "-4,601",
    "pct": "-97.8%"
   }
  ],
  "total": {
   "prev": "38,950",
   "curr": "6,194",
   "chg": "-32,756",
   "pct": "-84.1%"
  }
 },
 {
  "title": "International Markets · Branded — Top Losing URLs",
  "icon": "🌍",
  "col": "URL",
  "grp": "GSC",
  "wowPct": "-87.2%",
  "wowAbs": "-15,748",
  "items": [
   {
    "label": "fortinet.com/lat/support/product-downloads",
    "href": "https://www.fortinet.com/lat/support/product-downloads",
    "prev": "8,800",
    "curr": "1,287",
    "chg": "-7,513",
    "pct": "-85.4%"
   },
   {
    "label": "fortinet.com/uk/support/product-downloads",
    "href": "https://www.fortinet.com/uk/support/product-downloads",
    "prev": "5,312",
    "curr": "770",
    "chg": "-4,542",
    "pct": "-85.5%"
   },
   {
    "label": "fortinet.com/br/support/product-downloads",
    "href": "https://www.fortinet.com/br/support/product-downloads",
    "prev": "3,938",
    "curr": "245",
    "chg": "-3,693",
    "pct": "-93.8%"
   }
  ],
  "total": {
   "prev": "18,050",
   "curr": "2,302",
   "chg": "-15,748",
   "pct": "-87.2%"
  },
  "intlFor": "Branded Traffic (GSC) — Top Losing URLs"
 },
 {
  "title": "Branded Traffic (GSC) — Top Losing Keywords",
  "icon": "📈",
  "col": "Keywords",
  "grp": "GSC",
  "wowPct": "-59.58%",
  "wowAbs": "-66,338",
  "items": [
   {
    "label": "fortinet",
    "href": null,
    "prev": "7,604",
    "curr": "5,906",
    "chg": "-1,698",
    "pct": "-22.3%"
   },
   {
    "label": "fortigate",
    "href": null,
    "prev": "1,364",
    "curr": "537",
    "chg": "-827",
    "pct": "-60.6%"
   },
   {
    "label": "fortinet product matrix",
    "href": null,
    "prev": "649",
    "curr": "205",
    "chg": "-444",
    "pct": "-68.4%"
   }
  ],
  "total": {
   "prev": "9,617",
   "curr": "6,648",
   "chg": "-2,969",
   "pct": "-30.9%"
  }
 },
 {
  "title": "International Markets · Branded — Top Losing Keywords",
  "icon": "🌍",
  "col": "Keywords",
  "grp": "GSC",
  "wowPct": "-75.9%",
  "wowAbs": "-27,226",
  "items": [
   {
    "label": "forticlient vpn",
    "href": null,
    "prev": "14,202",
    "curr": "2,925",
    "chg": "-11,277",
    "pct": "-79.4%"
   },
   {
    "label": "forticlient",
    "href": null,
    "prev": "12,360",
    "curr": "2,084",
    "chg": "-10,276",
    "pct": "-83.1%"
   },
   {
    "label": "forticlient vpn download",
    "href": null,
    "prev": "9,302",
    "curr": "3,629",
    "chg": "-5,673",
    "pct": "-61.0%"
   }
  ],
  "total": {
   "prev": "35,864",
   "curr": "8,638",
   "chg": "-27,226",
   "pct": "-75.9%"
  },
  "intlFor": "Branded Traffic (GSC) — Top Losing Keywords"
 },
 {
  "title": "Non-Branded Traffic (GSC) — Top Losing URLs",
  "icon": "📈",
  "col": "URL",
  "grp": "GSC",
  "wowPct": "-81.80%",
  "wowAbs": "-32,480",
  "items": [
   {
    "label": "fortinet.com/resources/cyberglossary/proxy-server",
    "href": "https://www.fortinet.com/resources/cyberglossary/proxy-server",
    "prev": "2,659",
    "curr": "7",
    "chg": "-2,652",
    "pct": "-99.7%"
   },
   {
    "label": "fortinet.com/resources/cyberglossary/what-is-hacking",
    "href": "https://www.fortinet.com/resources/cyberglossary/what-is-hacking",
    "prev": "1,539",
    "curr": "1",
    "chg": "-1,538",
    "pct": "-99.9%"
   },
   {
    "label": "fortinet.com/resources/cyberglossary/fake-hacking",
    "href": "https://www.fortinet.com/resources/cyberglossary/fake-hacking",
    "prev": "1,200",
    "curr": "2",
    "chg": "-1,198",
    "pct": "-99.8%"
   }
  ],
  "total": {
   "prev": "5,398",
   "curr": "10",
   "chg": "-5,388",
   "pct": "-99.8%"
  }
 },
 {
  "title": "Non-Branded Traffic (GSC) — Top Losing Keywords",
  "icon": "📈",
  "col": "Keywords",
  "grp": "GSC",
  "wowPct": "-81.80%",
  "wowAbs": "-32,480",
  "items": [
   {
    "label": "proxy server",
    "href": null,
    "prev": "1,551",
    "curr": "26",
    "chg": "-1,525",
    "pct": "-98.3%"
   },
   {
    "label": "proxy",
    "href": null,
    "prev": "1,245",
    "curr": "142",
    "chg": "-1,103",
    "pct": "-88.6%"
   },
   {
    "label": "hacking",
    "href": null,
    "prev": "1,000",
    "curr": "2",
    "chg": "-998",
    "pct": "-99.8%"
   }
  ],
  "total": {
   "prev": "3,796",
   "curr": "170",
   "chg": "-3,626",
   "pct": "-95.5%"
  }
 },
 {
  "title": "/cyberglossary (GA) — Top Losing URLs",
  "icon": "📖",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-72.72%",
  "wowAbs": "-19,865",
  "items": [
   {
    "label": "fortinet.com/resources/cyberglossary/what-is-hacking",
    "href": "https://www.fortinet.com/resources/cyberglossary/what-is-hacking",
    "prev": "964",
    "curr": "60",
    "chg": "-904",
    "pct": "-93.8%"
   },
   {
    "label": "fortinet.com/resources/cyberglossary/proxy-server",
    "href": "https://www.fortinet.com/resources/cyberglossary/proxy-server",
    "prev": "785",
    "curr": "20",
    "chg": "-765",
    "pct": "-97.5%"
   },
   {
    "label": "fortinet.com/resources/cyberglossary/recent-cyber-attacks",
    "href": "https://www.fortinet.com/resources/cyberglossary/recent-cyber-attacks",
    "prev": "743",
    "curr": "16",
    "chg": "-727",
    "pct": "-97.8%"
   }
  ],
  "total": {
   "prev": "2,492",
   "curr": "96",
   "chg": "-2,396",
   "pct": "-96.1%"
  }
 },
 {
  "title": "International Markets · /cyberglossary — Top Losing URLs",
  "icon": "🌍",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-94.5%",
  "wowAbs": "-551",
  "items": [
   {
    "label": "fortinet.com/lat/resources/cyberglossary/what-is-ip-address",
    "href": "https://www.fortinet.com/lat/resources/cyberglossary/what-is-ip-address",
    "prev": "245",
    "curr": "12",
    "chg": "-233",
    "pct": "-95.1%"
   },
   {
    "label": "fortinet.com/lat/resources/cyberglossary/what-is-cybersecurity",
    "href": "https://www.fortinet.com/lat/resources/cyberglossary/what-is-cybersecurity",
    "prev": "182",
    "curr": "16",
    "chg": "-166",
    "pct": "-91.2%"
   },
   {
    "label": "fortinet.com/lat/resources/cyberglossary/computer-virus",
    "href": "https://www.fortinet.com/lat/resources/cyberglossary/computer-virus",
    "prev": "156",
    "curr": "4",
    "chg": "-152",
    "pct": "-97.4%"
   }
  ],
  "total": {
   "prev": "583",
   "curr": "32",
   "chg": "-551",
   "pct": "-94.5%"
  },
  "intlFor": "/cyberglossary (GA) — Top Losing URLs"
 },
 {
  "title": "/blog (GA) — Top Losing URLs",
  "icon": "📝",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-11.66%",
  "wowAbs": "-304",
  "items": [
   {
    "label": "fortinet.com/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "href": "https://www.fortinet.com/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "prev": "407",
    "curr": "239",
    "chg": "-168",
    "pct": "-41.3%"
   },
   {
    "label": "fortinet.com/blog/business-and-technology/fortinet-offers-free-cybersecurity-training-courses",
    "href": "https://www.fortinet.com/blog/business-and-technology/fortinet-offers-free-cybersecurity-training-courses",
    "prev": "104",
    "curr": "29",
    "chg": "-75",
    "pct": "-72.1%"
   },
   {
    "label": "fortinet.com/blog/industry-trends/understanding-php2shell-vulnerabilities-and-reducing-risk-while-you-patch",
    "href": "https://www.fortinet.com/blog/industry-trends/understanding-php2shell-vulnerabilities-and-reducing-risk-while-you-patch",
    "prev": "41",
    "curr": "6",
    "chg": "-35",
    "pct": "-85.4%"
   }
  ],
  "total": {
   "prev": "552",
   "curr": "274",
   "chg": "-278",
   "pct": "-50.4%"
  }
 },
 {
  "title": "International Markets · /blog — Top Losing URLs",
  "icon": "🌍",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-68.7%",
  "wowAbs": "-283",
  "items": [
   {
    "label": "fortinet.com/jp/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "href": "https://www.fortinet.com/jp/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "prev": "339",
    "curr": "119",
    "chg": "-220",
    "pct": "-64.9%"
   },
   {
    "label": "fortinet.com/jp/blog/industry-trends/understanding-php2shell-vulnerabilities-and-reducing-risk-while-you-patch",
    "href": "https://www.fortinet.com/jp/blog/industry-trends/understanding-php2shell-vulnerabilities-and-reducing-risk-while-you-patch",
    "prev": "73",
    "curr": "10",
    "chg": "-63",
    "pct": "-86.3%"
   }
  ],
  "total": {
   "prev": "412",
   "curr": "129",
   "chg": "-283",
   "pct": "-68.7%"
  },
  "intlFor": "/blog (GA) — Top Losing URLs"
 },
 {
  "title": "/solutions (GA) — Top Gaining URLs",
  "icon": "🧩",
  "col": "URL",
  "grp": "GA",
  "wowPct": "+50.47%",
  "wowAbs": "+1,244",
  "items": [
   {
    "label": "fortinet.com/solutions/unified-endpoint",
    "href": "https://www.fortinet.com/solutions/unified-endpoint",
    "prev": "11",
    "curr": "262",
    "chg": "+251",
    "pct": "+2281.8%"
   },
   {
    "label": "fortinet.com/solutions/industries/government/state-and-local",
    "href": "https://www.fortinet.com/solutions/industries/government/state-and-local",
    "prev": "0",
    "curr": "234",
    "chg": "+234",
    "pct": "+23400%"
   },
   {
    "label": "fortinet.com/solutions",
    "href": "https://www.fortinet.com/solutions",
    "prev": "89",
    "curr": "289",
    "chg": "+200",
    "pct": "+224.7%"
   }
  ],
  "total": {
   "prev": "100",
   "curr": "785",
   "chg": "+685",
   "pct": "+685.0%"
  }
 },
 {
  "title": "/products (GA) — Top Losing URLs",
  "icon": "📦",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-38.69%",
  "wowAbs": "-4,914",
  "items": [
   {
    "label": "fortinet.com/products/next-generation-firewall",
    "href": "https://www.fortinet.com/products/next-generation-firewall",
    "prev": "1,493",
    "curr": "880",
    "chg": "-613",
    "pct": "-41.1%"
   },
   {
    "label": "fortinet.com/products/endpoint-security/forticlient",
    "href": "https://www.fortinet.com/products/endpoint-security/forticlient",
    "prev": "1,537",
    "curr": "1,025",
    "chg": "-512",
    "pct": "-33.3%"
   },
   {
    "label": "fortinet.com/products/ethernet-switches",
    "href": "https://www.fortinet.com/products/ethernet-switches",
    "prev": "671",
    "curr": "360",
    "chg": "-311",
    "pct": "-46.3%"
   }
  ],
  "total": {
   "prev": "3,701",
   "curr": "2,265",
   "chg": "-1,436",
   "pct": "-38.8%"
  }
 },
 {
  "title": "International Markets · /products — Top Losing URLs",
  "icon": "🌍",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-55.9%",
  "wowAbs": "-563",
  "items": [
   {
    "label": "fortinet.com/jp/products/next-generation-firewall",
    "href": "https://www.fortinet.com/jp/products/next-generation-firewall",
    "prev": "612",
    "curr": "367",
    "chg": "-245",
    "pct": "-40.0%"
   },
   {
    "label": "fortinet.com/lat/products/endpoint-security/forticlient",
    "href": "https://www.fortinet.com/lat/products/endpoint-security/forticlient",
    "prev": "260",
    "curr": "51",
    "chg": "-209",
    "pct": "-80.4%"
   },
   {
    "label": "fortinet.com/tw/products/endpoint-security/forticlient",
    "href": "https://www.fortinet.com/tw/products/endpoint-security/forticlient",
    "prev": "136",
    "curr": "27",
    "chg": "-109",
    "pct": "-80.1%"
   }
  ],
  "total": {
   "prev": "1,008",
   "curr": "445",
   "chg": "-563",
   "pct": "-55.9%"
  },
  "intlFor": "/products (GA) — Top Losing URLs"
 },
 {
  "title": "/about-us (GA) — Top Losing URLs",
  "icon": "🏢",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-19.31%",
  "wowAbs": "-746",
  "items": [
   {
    "label": "fortinet.com/corporate/about-us/contact-us",
    "href": "https://www.fortinet.com/corporate/about-us/contact-us",
    "prev": "420",
    "curr": "197",
    "chg": "-223",
    "pct": "-53.1%"
   },
   {
    "label": "fortinet.com/corporate/about-us/legal",
    "href": "https://www.fortinet.com/corporate/about-us/legal",
    "prev": "271",
    "curr": "148",
    "chg": "-123",
    "pct": "-45.4%"
   },
   {
    "label": "fortinet.com/corporate/about-us/request-a-quote",
    "href": "https://www.fortinet.com/corporate/about-us/request-a-quote",
    "prev": "215",
    "curr": "98",
    "chg": "-117",
    "pct": "-54.4%"
   }
  ],
  "total": {
   "prev": "906",
   "curr": "443",
   "chg": "-463",
   "pct": "-51.1%"
  }
 },
 {
  "title": "Direct Relevant Traffic (GA) — Top Losing URLs",
  "icon": "🔗",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-4.06%",
  "wowAbs": "-3,631",
  "items": [
   {
    "label": "fortinet.com/corporate/about-us/privacy",
    "href": "https://www.fortinet.com/corporate/about-us/privacy",
    "prev": "2,069",
    "curr": "1,474",
    "chg": "-595",
    "pct": "-28.8%"
   },
   {
    "label": "fortinet.com/corporate/about-us/about-us",
    "href": "https://www.fortinet.com/corporate/about-us/about-us",
    "prev": "188",
    "curr": "0",
    "chg": "-188",
    "pct": "-100.0%"
   },
   {
    "label": "fortinet.com/nse-training",
    "href": "https://www.fortinet.com/nse-training",
    "prev": "561",
    "curr": "412",
    "chg": "-149",
    "pct": "-26.6%"
   }
  ],
  "total": {
   "prev": "2,818",
   "curr": "1,886",
   "chg": "-932",
   "pct": "-33.1%"
  }
 },
 {
  "title": "International Markets · Direct — Top Losing URLs",
  "icon": "🌍",
  "col": "URL",
  "grp": "GA",
  "wowPct": "-31.4%",
  "wowAbs": "-1,188",
  "items": [
   {
    "label": "fortinet.com/jp/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "href": "https://www.fortinet.com/jp/blog/ciso-collective/fortinet-releases-security-hardening-release-for-multiple-products",
    "prev": "665",
    "curr": "194",
    "chg": "-471",
    "pct": "-70.8%"
   },
   {
    "label": "fortinet.com/br/support/product-downloads",
    "href": "https://www.fortinet.com/br/support/product-downloads",
    "prev": "432",
    "curr": "1",
    "chg": "-431",
    "pct": "-99.8%"
   },
   {
    "label": "fortinet.com/lat/support/product-downloads",
    "href": "https://www.fortinet.com/lat/support/product-downloads",
    "prev": "2,684",
    "curr": "2,398",
    "chg": "-286",
    "pct": "-10.7%"
   }
  ],
  "total": {
   "prev": "3,781",
   "curr": "2,593",
   "chg": "-1,188",
   "pct": "-31.4%"
  },
  "intlFor": "Direct Relevant Traffic (GA) — Top Losing URLs"
 },
 {
  "title": "Referrals (GA) — Top Gaining URLs",
  "icon": "↗️",
  "col": "URL",
  "grp": "GA",
  "wowPct": "+46.18%",
  "wowAbs": "+6,035",
  "items": [
   {
    "label": "fortinet.com/products/endpoint-security/forticlient",
    "href": "https://www.fortinet.com/products/endpoint-security/forticlient",
    "prev": "2,740",
    "curr": "6,123",
    "chg": "+3,383",
    "pct": "+123.5%"
   },
   {
    "label": "fortinet.com/library/gtm/secops",
    "href": "https://www.fortinet.com/library/gtm/secops",
    "prev": "728",
    "curr": "1,246",
    "chg": "+518",
    "pct": "+71.2%"
   },
   {
    "label": "fortinet.com/library/gtm",
    "href": "https://www.fortinet.com/library/gtm",
    "prev": "722",
    "curr": "1,233",
    "chg": "+511",
    "pct": "+70.8%"
   }
  ],
  "total": {
   "prev": "4,190",
   "curr": "8,602",
   "chg": "+4,412",
   "pct": "+105.3%"
  }
 }
];

const GlCard = ({s,extra}:{s:typeof GL_SECTIONS[number];extra?:typeof GL_SECTIONS[number]}) => {
  const grid = '1fr 140px 140px 90px 90px';
  const col = (v:string) => v.startsWith('-') ? '#D93025' : '#059669';
  const hd = {fontSize:8,fontWeight:800,color:'var(--text3)',textTransform:'uppercase' as const,letterSpacing:'.07em',textAlign:'right' as const};
  const mono = {fontFamily:"'DM Mono',monospace"};
  const renderBody = (sec:typeof GL_SECTIONS[number]) => (
    <>
      <div style={{display:'grid',gridTemplateColumns:grid,gap:8,padding:'6px 12px',marginBottom:2,borderBottom:'1px solid var(--border)'}}>
        <span style={{...hd,textAlign:'left'}}>{sec.col}</span>
        <span style={hd}>{GL_PERIOD_PREV}</span>
        <span style={hd}>{GL_PERIOD_CUR}</span>
        <span style={hd}>Change</span>
        <span style={hd}>% Change</span>
      </div>
      {sec.items.map((r,i)=>(
        <div key={i} style={{display:'grid',gridTemplateColumns:grid,gap:8,padding:'9px 12px',borderRadius:7,background:i%2===0?'var(--surface2)':'transparent',marginBottom:4,alignItems:'center'}}>
          {r.href
            ? <a href={r.href} target="_blank" rel="noopener noreferrer" style={{fontSize:11,fontWeight:700,color:'#1A56DB',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',textDecoration:'none',display:'block',cursor:'pointer',...mono}}>{r.label}</a>
            : <span style={{fontSize:11,fontWeight:700,color:'var(--text)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',...mono}}>{r.label}</span>}
          <span style={{fontSize:12,fontWeight:700,color:'var(--text)',textAlign:'right',...mono}}>{r.prev}</span>
          <span style={{fontSize:12,fontWeight:700,color:'var(--text)',textAlign:'right',...mono}}>{r.curr}</span>
          <span style={{fontSize:12,fontWeight:800,color:col(r.chg),textAlign:'right',...mono}}>{r.chg}</span>
          <span style={{fontSize:12,fontWeight:800,color:col(r.pct),textAlign:'right',...mono}}>{r.pct}</span>
        </div>
      ))}
      <div style={{display:'grid',gridTemplateColumns:grid,gap:8,padding:'9px 12px',borderTop:'2px solid var(--border)',marginTop:4,alignItems:'center'}}>
        <span style={{fontSize:11,fontWeight:800,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.05em'}}>Top {sec.items.length} Total</span>
        <span style={{fontSize:13,fontWeight:900,color:'var(--text)',textAlign:'right',...mono}}>{sec.total.prev}</span>
        <span style={{fontSize:13,fontWeight:900,color:'var(--text)',textAlign:'right',...mono}}>{sec.total.curr}</span>
        <span style={{fontSize:13,fontWeight:900,color:col(sec.total.chg),textAlign:'right',...mono}}>{sec.total.chg}</span>
        <span style={{fontSize:13,fontWeight:900,color:col(sec.total.pct),textAlign:'right',...mono}}>{sec.total.pct}</span>
      </div>
    </>
  );
  return (
    <div className="fn-card fn-full" style={{marginBottom:16}}>
      <div className="fn-card-head">
        <div className="fn-card-icon" style={{background:'rgba(124,58,237,.08)'}}>{s.icon}</div>
        <span className="fn-card-title">{s.title}</span>
        <span className="fn-card-meta">{GL_PERIOD_PREV} vs {GL_PERIOD_CUR}, 2026</span>
        <div style={{marginLeft:'auto',display:'flex',gap:16,alignItems:'center'}}>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:9,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.06em',fontWeight:700}}>WoW Change</div>
            <div style={{fontSize:13,fontWeight:900,color:col(s.wowPct),...mono}}>{s.wowPct} <span style={{fontSize:11,color:'var(--text3)',fontWeight:600}}>/ {s.wowAbs}</span></div>
          </div>
        </div>
      </div>
      {renderBody(s)}
      {extra && (
        <div style={{marginTop:18,paddingTop:14,borderTop:'1px dashed var(--border)'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'0 12px 6px'}}>
            <span style={{fontSize:14}}>{extra.icon}</span>
            <span className="fn-card-title">{extra.title}</span>
            <span style={{marginLeft:'auto',fontSize:13,fontWeight:900,color:col(extra.wowPct),...mono}}>{extra.wowPct} <span style={{fontSize:11,color:'var(--text3)',fontWeight:600}}>/ {extra.wowAbs}</span></span>
          </div>
          {renderBody(extra)}
        </div>
      )}
    </div>
  );
};

const KW_FUNNEL_MAP: Record<string,'TOFU'|'MOFU'|'BOFU'> = {
  // NGFW — TOFU
  'what is a firewall':'TOFU','firewall':'TOFU','web application firewall':'TOFU',
  'firewalls':'TOFU','firewall configuration':'TOFU','hardware firewall':'TOFU',
  'network firewall':'TOFU','network firewall security':'TOFU','waf security':'TOFU',
  'what is enterprise firewall':'MOFU','ngfw definition':'MOFU',
  'advantages to next generation firewalls':'MOFU','next generation enterprise firewall':'MOFU',
  // NGFW — BOFU
  'ngfw':'BOFU','next generation firewall':'BOFU','firewall next generation':'BOFU',
  'next gen firewall':'BOFU','enterprise firewall':'BOFU','small business firewall':'BOFU',
  'business firewall':'BOFU','business firewall solutions':'BOFU','enterprise grade firewall':'BOFU',
  'firewall price':'BOFU','firewall cost':'BOFU','layer 3 firewall':'BOFU',
  'network firewall security price':'BOFU','network firewall price':'BOFU',
  'cheap firewall':'BOFU','firewall security price':'BOFU','nexgen firewall':'BOFU',
  'firewall price comparison':'BOFU','firewall security price in usa':'BOFU',
  'how much is a network firewall':'BOFU','low cost firewall':'BOFU',
  'physical firewall prices':'BOFU','next generation application firewall':'BOFU',
  'add a next generation firewall':'BOFU','ngfw products':'BOFU',
  'next generation firewall appliance':'BOFU','affordable firewall':'BOFU',
  'enterprise firewall router':'BOFU','price of hardware firewall':'BOFU',
  'network firewall cost':'BOFU','network based firewall':'BOFU',
  'enterprise security firewall':'BOFU',
  // SD-WAN — TOFU
  'wan':'TOFU','sd wan':'TOFU','sd-wan':'TOFU','sdwan':'TOFU','wan definition':'TOFU',
  'what is sd-wan':'TOFU','sd wan security':'TOFU','sd wan explained':'TOFU',
  'sd wan technology':'TOFU','what is sd wan':'TOFU',
  // SD-WAN — MOFU
  'sd wan vs mpls':'MOFU','managed sd wan solutions':'MOFU',
  // SD-WAN — BOFU
  'managed sd wan':'BOFU','sd wan companies':'BOFU','top sd wan vendors':'BOFU',
  'top sd wan providers':'BOFU','best sd wan':'BOFU','sd wan vendors comparison':'BOFU',
  'sd wan for small business':'BOFU','sd wan and cloud':'BOFU',
  'sd wan hardware vendors':'BOFU','sd wan multi cloud':'BOFU',
  'small business wan':'BOFU','sd wan ready':'BOFU','managed service sd wan':'BOFU',
  'sd wan managed services':'BOFU',
  // NAC — TOFU
  'access control':'TOFU','byod':'TOFU','iot security':'TOFU',
  'identity access management':'TOFU','network access control':'TOFU',
  'iam identity access management':'TOFU','what is network access control':'TOFU',
  'access control security':'TOFU','bring your own device':'TOFU',
  // NAC — MOFU
  'access control management':'MOFU','access control services':'MOFU',
  'access control list example':'MOFU','types of access control list':'MOFU',
  'identity and access management system':'MOFU','access control technologies':'MOFU',
  // NAC — BOFU
  'nac solutions':'BOFU','iot security solutions':'BOFU','iot firewall':'BOFU',
  'access control solutions':'BOFU','access control devices':'BOFU',
  'network access control products':'BOFU','nac service':'BOFU',
  'nac network access control products':'BOFU','nac technology':'BOFU',
  'network access control software':'BOFU',
  // Zero Trust — TOFU
  'zero trust':'TOFU','zero trust architecture':'TOFU','zero trust security':'TOFU',
  'zero trust network access':'TOFU','what is zero trust':'TOFU',
  'zero trust model':'TOFU','zero trust network':'TOFU',
  'what is zero trust security':'TOFU','what is zero trust networking':'TOFU',
  'what is zero trust network access':'TOFU','zero trust security model':'TOFU',
  'vpn vs ztna':'MOFU',
  // Zero Trust — BOFU
  'ztna':'BOFU',
  // Top Opportunities — TOFU
  'vpn':'TOFU','zero day':'TOFU','cybersecurity':'TOFU','proxy':'TOFU',
  'what is malware':'TOFU','what is phishing':'TOFU','phishing':'TOFU',
  'ips':'TOFU','malware':'TOFU','ddos':'TOFU','ransomware':'TOFU',
  'ddos attack':'TOFU','multi factor authentication':'TOFU','oauth':'TOFU','iam':'TOFU',
  'internet of things':'TOFU','proxy server':'TOFU','what is a proxy server':'TOFU',
  'phishing definition':'TOFU','how does vpn work':'TOFU','malware definition':'TOFU',
  // Top Opportunities — BOFU
  'ethernet switch':'BOFU','vpn service':'BOFU',
  // AI Cybersecurity — TOFU
  'ai in cybersecurity':'TOFU','ai security':'TOFU','deepfake ai':'TOFU',
  'ai data center':'TOFU','ai adoption':'TOFU','ai deepfakes':'TOFU',
  'how can generative ai be used in cybersecurity':'TOFU',
  'artificial intelligence in cybersecurity':'TOFU','ai security risk':'TOFU',
  'ai cybersecurity':'TOFU','cybersecurity and ai':'TOFU','what is ai security':'TOFU',
  // AI Cybersecurity — MOFU
  'aiops':'MOFU','ai secops':'MOFU',
  // AI Cybersecurity — BOFU
  'ai cybersecurity tools':'BOFU','ai security solutions':'BOFU',
  'gen ai security solutions':'BOFU','ai cybersecurity certification':'BOFU',
  'ai cybersecurity software':'BOFU','aiops tools':'BOFU','aiops software':'BOFU',
  'aiops platforms':'BOFU','aiops vendors':'BOFU','ai cybersecurity providers':'BOFU',
  'ai cyber security companies':'BOFU','best ai security companies':'BOFU',
  'ai security vendor':'BOFU','which are the top ai security companies':'BOFU',
  'what companies provide ai security platforms':'BOFU','ai security platfrom':'BOFU',
  'ai security software':'BOFU','ai security services':'BOFU',
  'ai security companies':'BOFU','ai security providers':'BOFU',
  'ai cybersecurity solutions':'BOFU','top ai cybersecurity vendors':'BOFU',
  'list of ai cybersecurity tools':'BOFU','gen ai security platform':'BOFU',
  // OT Security — TOFU
  'ot security':'TOFU','ot cybersecurity':'TOFU','what is ot security':'TOFU',
  'operational technology security':'TOFU','what is operational technology':'TOFU',
  'ot technology':'TOFU','ot network security':'TOFU',
  'operational technology cyber security':'TOFU','ot/ics cybersecurity':'TOFU',
  'ot network architecture':'TOFU',
  // OT Security — BOFU
  'ot security solutions':'BOFU','best ot security for critical infrastructure':'BOFU',
  'ot cyber security companies':'BOFU','ot security companies':'BOFU',
  'ot security assessment':'BOFU','ot security company':'BOFU',
  'best ot security companies':'BOFU','ot cybersecurity vendors':'BOFU',
  // Quantum Security — TOFU
  'post-quantum cryptography':'TOFU','pqc':'TOFU','quantum key distribution':'TOFU',
  'quantum security':'TOFU','qkd':'TOFU','q-day':'TOFU','quantum computing':'TOFU',
  'quantum cryptography':'TOFU','harvest now decrypt later':'TOFU',
  'post quantum readiness':'TOFU','quantum readiness':'TOFU','what is pqc':'TOFU',
  // Quantum Security — MOFU
  'quantum encryption':'MOFU','post-quantum cryptography standards':'MOFU',
  'cryptographic agility':'MOFU',
  // Quantum Security — BOFU
  'pqc migration':'BOFU','quantum security solutions':'BOFU',
  // SASE — TOFU
  'sase':'TOFU','sase meaning':'TOFU','what is sase':'TOFU',
  'secure access service edge':'TOFU','security service edge':'TOFU',
  'sase architecture':'TOFU','sase definition':'TOFU','sase network':'TOFU','sse':'TOFU',
  'sase providers':'MOFU','sase vendors':'MOFU','ai sase':'MOFU','what is sse':'TOFU',
  // SASE — BOFU
  'sase solutions':'BOFU','single vendor sase':'BOFU','ai powered sase':'BOFU',
  'sase provider':'BOFU','sase security platform':'BOFU',
};

// ═══════════════════ UTILS ═══════════════════
function fmtVol(v: number | null | undefined): string {
  if(!v||v===0)return'—';
  if(v>=1000000)return(v/1000000).toFixed(1)+'M';
  if(v>=1000)return(v/1000).toFixed(0)+'K';
  return String(v);
}
function rankColor(r: number | null): string {
  if(!r)return'rgba(226,232,240,0.8)';
  if(r===1)return'rgba(10,122,85,.35)';
  if(r<=3)return'rgba(10,122,85,.22)';
  if(r<=5)return'rgba(26,86,219,.28)';
  if(r<=10)return'rgba(180,83,9,.28)';
  if(r<=20)return'rgba(217,48,37,.25)';
  return'rgba(217,48,37,.4)';
}
function rankTextColor(r: number | null): string {
  if(!r)return'#94A3B8';
  if(r===1)return'#065F46';
  if(r<=5)return'#1E40AF';
  if(r<=10)return'#92400E';
  return'#B71C1C';
}
function catClass(cat: string): string {
  const m: Record<string,string>={'Top Opportunities':'fn-cat-top','NAC':'fn-cat-nac','NGFW':'fn-cat-ngfw','Zero Trust':'fn-cat-zt','SD-WAN':'fn-cat-sdwan','AI Cybersecurity':'fn-cat-ai','OT Security':'fn-cat-ot','Quantum Security':'fn-cat-qsec','SASE':'fn-cat-sase','Cloud Security':'fn-cat-cloud','SecOps':'fn-cat-secops'};
  return m[cat]||'';
}
function rankBadgeClass(r: number | null | undefined): string {
  if(r==null||r===0)return'fn-r-bad';
  if(r===1)return'fn-r1';
  if(r<=5)return'fn-r2';
  if(r<=15)return'fn-r3';
  return'fn-r-bad';
}
function catColor(cat: string): string {
  const m: Record<string,string>={'Top Opportunities':'#D93025','NAC':'#1A56DB','NGFW':'#0A7A55','Zero Trust':'#7C3AED','SD-WAN':'#B45309','AI Cybersecurity':'#F59E0B','OT Security':'#6366F1','Quantum Security':'#EC4899','SASE':'#06B6D4','Cloud Security':'#0EA5E9','SecOps':'#14B8A6'};
  return m[cat]||'#64748B';
}


// ═══════════════════ TRAFFIC DATA (GSC + GA) ═════════════════════════════
// Source: GSC and Google Analytics · WW · Weekly (Sun–Sat) · Dec 31, 2025 → Dec 09, 2026
const TRAFFIC_WEEKS = ["Dec 31","Jan 7","Jan 14","Jan 21","Jan 28","Feb 4","Feb 11","Feb 18","Feb 25","Mar 4","Mar 11","Mar 18","Mar 25","Apr 1","Apr 8","Apr 15","Apr 22","Apr 29","May 6","May 13","May 20","May 27","Jun 3","Jun 10","Jun 17","Jun 24","Jul 1","Jul 8","Jul 15","Jul 22","Jul 29","Aug 5","Aug 12","Aug 19","Aug 26","Sep 2","Sep 9","Sep 16","Sep 23","Sep 30","Oct 7","Oct 14","Oct 21","Oct 28","Nov 4","Nov 11","Nov 18","Nov 25","Dec 2","Dec 9"];

const TRAFFIC_DATA = {
  allOrganic:    [210631,176959,316108,334632,364458,378345,381452,378974,338014,369274,368718,375747,347444,356155,315669,340454,360656,356914,313707,337993,339539,337851,299861,312500,323536,320217,316566,292047,295550,296426,286447,282713,275762,248282,266180,261225,270161,279346,285662,283336,284951,279517,267163,315927,308974,308376,292889,278473,241249,76149],
  branded:       [94649,78586,142605,149523,157485,166374,166231,164636,144463,156891,160076,161115,147779,149305,134728,143435,150963,150830,131068,143951,144878,144807,124964,135587,141935,144808,146688,136851,136376,136031,130392,129066,125682,114823,119056,117587,120028,120522,123289,124744,126752,123579,118120,145779,139865,131594,129222,122686,111337,44999],
  nonBranded:    [39288,40198,49403,48703,58219,53000,54194,54751,51917,56701,54652,57196,54727,56595,51413,54790,55508,52613,50198,52563,52384,51477,53723,53212,51608,49493,47593,44792,45258,49945,49541,47616,47821,46272,50583,48192,49893,51530,50569,50195,50413,48386,47117,48255,50432,55728,49781,48231,39708,7228],
  cyberglossary: [28520,26589,39739,41834,45887,48672,52580,52634,47755,53200,51533,50918,47597,49458,42574,49203,50212,49308,44057,43776,44339,42874,39714,40927,41433,39499,34981,31242,33064,33968,31122,31575,30970,28903,33015,31935,33641,34806,34225,33387,33363,34253,34041,35264,34204,32718,32317,32807,27316,7451],
  homePage:      [4015,4194,7729,7354,8766,10028,9409,9416,8592,9150,9092,9112,8097,8091,7579,7921,8061,8308,7562,7443,7215,7125,6534,7257,7480,7532,6862,6273,6476,7034,6604,6676,6394,6462,6623,6407,6455,6523,6575,6786,6550,6468,6307,7988,7776,7340,6697,6492,4987,3480],
  blog:          [2367,2035,3287,3044,4489,6859,4721,3944,3377,3629,3651,3661,3397,3195,2908,3226,3179,4108,2765,2583,2837,2845,2358,2663,2870,4331,8003,4199,3436,2887,2496,2345,2221,1982,2184,2148,2112,2040,2257,2004,2059,2674,2248,18442,14354,6035,7162,3418,2608,2304],
  articles:      [105,103,202,242,253,293,300,295,302,320,300,307,289,284,250,272,287,272,272,267,271,512,223,266,266,301,260,223,274,252,197,188,192,192,186,192,195,223,214,192,194,203,182,219,214,201,236,221,191,190],
  solutions:     [1924,1476,3234,3607,3987,4180,4220,4071,3690,3911,3884,3875,3439,3756,3280,3748,4087,3995,3352,3447,3678,3808,3307,3394,3625,3437,3252,2724,3005,2958,2840,2791,2747,2575,2768,2750,2984,2723,2739,2511,2443,2599,2571,2892,2879,2540,2623,2472,2465,3709],
  products:      [11506,8012,17221,17963,19108,24515,21018,20441,18352,19705,19869,20187,18187,18320,16348,18329,18971,19683,16354,17264,19084,18894,16757,18090,18741,17792,17544,15656,16173,16032,15130,15109,15177,15297,16775,16650,16806,15258,14657,13891,14643,14264,13784,16339,16931,14740,14492,13943,12701,7787],
  aboutUs:       [3449,2575,5423,5305,5821,5941,6116,5757,5285,5674,5792,6404,5733,5700,5105,6373,6783,6953,5191,5223,5664,5684,5497,5638,5734,5735,5170,5063,5991,5981,5638,6149,5959,5596,6338,6015,5176,5289,5206,4601,4901,4590,4409,5484,5858,4921,4717,4820,3863,3117],
  directGA:         [86307,70744,115528,128971,109499,116029,129917,132972,143019,103659,108183,137028,109527,172648,144528,121981,126870,147052,125088,134833,139674,161698,174868,211459,190773,178866,137219,118425,121673,97430,94872,108806,80664,79635,93322,113930,97017,86343,98178,109243,94012,86982,108138,150125,163346,125700,123230,99370,94873,87384],
  directValid:      [84818,69655,113813,126840,107416,104294,106257,99542,93837,100631,106607,122660,108027,114502,100915,109946,115443,122067,123372,133085,137827,160335,173188,190245,189354,177375,130958,93841,97883,95654,92233,90687,79426,77517,86569,86469,84631,82858,89254,84207,91441,84178,89718,130305,123036,91203,92975,86772,89477,85846],
  directDownloads:  [67661,55300,88620,100997,80696,77972,77950,71720,69697,74282,79827,95874,82542,89435,76641,84386,89510,96310,100756,108863,113223,134726,150400,165439,164061,151928,104612,67503,77458,77959,74905,74030,63034,61210,69769,70394,68463,67302,73146,67872,73413,66277,71787,108780,99932,71476,72512,66184,69789,58828],
  referrals:        [8173,6700,10133,10290,11142,12690,12115,11349,9783,10671,10872,11469,10297,10249,9866,11459,10878,11521,10057,10872,11487,12067,10627,11341,10831,10640,13624,10239,10810,11337,11299,10729,10384,9278,10623,10570,10810,10424,11842,10866,18594,18312,11816,24508,22399,18262,17915,13789,13069,19104],
};

// WoW change values (Dec 02 → Dec 09)
const TRAFFIC_WOW = {
    allOrganic:        {pct: -68.44,  abs:-165100},
    branded:           {pct: -59.58,  abs:-66338},
    nonBranded:        {pct: -81.80,  abs:-32480},
    cyberglossary:     {pct: -72.72,  abs:-19865},
    homePage:          {pct: -30.22,  abs:-1507},
    blog:              {pct: -11.66,  abs:-304},
    articles:          {pct: -0.52,  abs:-1},
    solutions:         {pct: 50.47,  abs:1244},
    products:          {pct: -38.69,  abs:-4914},
    aboutUs:           {pct: -19.31,  abs:-746},
    directGA:          {pct: -7.89,  abs:-7489},
    directValid:       {pct: -4.06,  abs:-3631},
    directDownloads:   {pct: -15.71,  abs:-10961},
    referrals:         {pct: 46.18,  abs:6035},
};

type KwRow = {kw:string;cat:string;funnel:string;sv:number;prev:string;cur:number|string};
// Dec 09, 2026 (wk50) · source: 11 Category With AIO Data.csv (11 categories) · one row per tracked keyword/category, so list length = KPI count
const RANK_11_100:KwRow[] = [
  {kw:"cloud security tips",cat:"Cloud Security",funnel:"TOFU",sv:823000,prev:'1',cur:13},
  {kw:"vpn",cat:"Top Opportunities",funnel:"TOFU",sv:673000,prev:'12',cur:20},
  {kw:"zero day",cat:"Top Opportunities",funnel:"TOFU",sv:368000,prev:'6',cur:23},
  {kw:"proxy server",cat:"Top Opportunities",funnel:"TOFU",sv:33100,prev:'1',cur:14},
  {kw:"SOAR",cat:"SecOps",funnel:"TOFU",sv:33100,prev:'-',cur:12},
  {kw:"firewall",cat:"NGFW",funnel:"TOFU",sv:27100,prev:'59',cur:32},
  {kw:"firewall",cat:"Top Opportunities",funnel:"TOFU",sv:27100,prev:'59',cur:32},
  {kw:"AI in cybersecurity",cat:"AI Cybersecurity",funnel:"TOFU",sv:22200,prev:'1',cur:22},
  {kw:"SIEM",cat:"SecOps",funnel:"TOFU",sv:22200,prev:'15',cur:40},
  {kw:"ethernet switch",cat:"Top Opportunities",funnel:"BOFU",sv:14800,prev:'-',cur:14},
  {kw:"single sign on",cat:"Top Opportunities",funnel:"TOFU",sv:12100,prev:'12',cur:12},
  {kw:"qos",cat:"Top Opportunities",funnel:"TOFU",sv:9900,prev:'1',cur:23},
  {kw:"zero trust",cat:"Zero Trust",funnel:"TOFU",sv:9900,prev:'21',cur:33},
  {kw:"cloud security",cat:"Cloud Security",funnel:"TOFU",sv:9900,prev:'24',cur:22},
  {kw:"AI security",cat:"AI Cybersecurity",funnel:"TOFU",sv:6600,prev:'21',cur:12},
  {kw:"wan definition",cat:"SD-WAN",funnel:"TOFU",sv:6600,prev:'23',cur:22},
  {kw:"zero trust architecture",cat:"Zero Trust",funnel:"TOFU",sv:6600,prev:'18',cur:18},
  {kw:"ai data center",cat:"AI Cybersecurity",funnel:"TOFU",sv:5400,prev:'29',cur:34},
  {kw:"deepfake ai",cat:"AI Cybersecurity",funnel:"TOFU",sv:5400,prev:'3',cur:28},
  {kw:"firewalls",cat:"NGFW",funnel:"TOFU",sv:5400,prev:'1',cur:29},
  {kw:"firewall configuration",cat:"NGFW",funnel:"TOFU",sv:5400,prev:'5',cur:18},
  {kw:"firewalls",cat:"Top Opportunities",funnel:"TOFU",sv:5400,prev:'1',cur:29},
  {kw:"zero trust security",cat:"Zero Trust",funnel:"TOFU",sv:5400,prev:'1',cur:34},
  {kw:"What is SIEM",cat:"SecOps",funnel:"TOFU",sv:5400,prev:'18',cur:31},
  {kw:"what is cloud infrastructure",cat:"Cloud Security",funnel:"TOFU",sv:5400,prev:'-',cur:18},
  {kw:"network firewall security",cat:"NGFW",funnel:"TOFU",sv:4400,prev:'18',cur:23},
  {kw:"Security information and event management",cat:"SecOps",funnel:"TOFU",sv:4400,prev:'14',cur:20},
  {kw:"SIEM tools",cat:"SecOps",funnel:"MOFU",sv:4400,prev:'-',cur:15},
  {kw:"cloud security solutions",cat:"Cloud Security",funnel:"MOFU",sv:4400,prev:'12',cur:12},
  {kw:"cloud security posture management",cat:"Cloud Security",funnel:"TOFU",sv:4400,prev:'13',cur:13},
  {kw:"cloud security solutions",cat:"Cloud Security",funnel:"MOFU",sv:4400,prev:'12',cur:12},
  {kw:"ot security",cat:"OT Security",funnel:"MOFU",sv:3600,prev:'1',cur:44},
  {kw:"What Is Sase",cat:"SASE",funnel:"TOFU",sv:3600,prev:'1',cur:13},
  {kw:"what is ddos",cat:"Top Opportunities",funnel:"TOFU",sv:3600,prev:'-',cur:34},
  {kw:"what is wan",cat:"SD-WAN",funnel:"TOFU",sv:2900,prev:'1',cur:13},
  {kw:"Attack surface management",cat:"SecOps",funnel:"TOFU",sv:2900,prev:'12',cur:22},
  {kw:"what is an ai data center",cat:"AI Cybersecurity",funnel:"TOFU",sv:2400,prev:'24',cur:36},
  {kw:"next generation firewall",cat:"NGFW",funnel:"BOFU",sv:2400,prev:'11',cur:11},
  {kw:"next gen firewall",cat:"NGFW",funnel:"BOFU",sv:2400,prev:'19',cur:21},
  {kw:"what is zero trust",cat:"Zero Trust",funnel:"TOFU",sv:2400,prev:'1',cur:21},
  {kw:"SIEM meaning",cat:"SecOps",funnel:"TOFU",sv:2400,prev:'-',cur:23},
  {kw:"CTEM",cat:"SecOps",funnel:"TOFU",sv:2400,prev:'1',cur:23},
  {kw:"cloud network security",cat:"Cloud Security",funnel:"TOFU",sv:2400,prev:'37',cur:55},
  {kw:"CWPP",cat:"Cloud Security",funnel:"TOFU",sv:2400,prev:'17',cur:14},
  {kw:"What Is Sse",cat:"SASE",funnel:"TOFU",sv:1900,prev:'-',cur:24},
  {kw:"Sase Solutions",cat:"SASE",funnel:"TOFU",sv:1900,prev:'1',cur:18},
  {kw:"zero trust network",cat:"Zero Trust",funnel:"TOFU",sv:1900,prev:'1',cur:20},
  {kw:"cloud security best practices",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'-',cur:23},
  {kw:"cloud security best practices",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'-',cur:23},
  {kw:"cloud data security",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'14',cur:14},
  {kw:"cloud security architecture",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'-',cur:20},
  {kw:"cloud security best practices",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'-',cur:23},
  {kw:"what does a firewall do",cat:"NGFW",funnel:"TOFU",sv:1600,prev:'1',cur:11},
  {kw:"ot cybersecurity",cat:"OT Security",funnel:"TOFU",sv:1600,prev:'1',cur:50},
  {kw:"sd wan solutions",cat:"SD-WAN",funnel:"TOFU",sv:1600,prev:'1',cur:39},
  {kw:"what is zero trust security",cat:"Zero Trust",funnel:"TOFU",sv:1600,prev:'1',cur:29},
  {kw:"security operations",cat:"SecOps",funnel:"TOFU",sv:1600,prev:'-',cur:18},
  {kw:"SIEM solutions",cat:"SecOps",funnel:"MOFU",sv:1600,prev:'1',cur:36},
  {kw:"Security as a Service",cat:"SecOps",funnel:"TOFU",sv:1600,prev:'17',cur:17},
  {kw:"what is cloud security",cat:"Cloud Security",funnel:"TOFU",sv:1600,prev:'19',cur:23},
  {kw:"cloud security challenges",cat:"Cloud Security",funnel:"TOFU",sv:1600,prev:'-',cur:19},
  {kw:"cloud application security",cat:"Cloud Security",funnel:"TOFU",sv:1600,prev:'1',cur:16},
  {kw:"SOAR tools",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:15},
  {kw:"SIEM security",cat:"SecOps",funnel:"TOFU",sv:1300,prev:'27',cur:32},
  {kw:"agentic ai security",cat:"AI Cybersecurity",funnel:"TOFU",sv:1000,prev:'22',cur:62},
  {kw:"cybersecurity and ai",cat:"AI Cybersecurity",funnel:"TOFU",sv:1000,prev:'1',cur:13},
  {kw:"what are ai data centers",cat:"AI Cybersecurity",funnel:"TOFU",sv:1000,prev:'22',cur:50},
  {kw:"deepfakes meaning",cat:"AI Cybersecurity",funnel:"TOFU",sv:1000,prev:'19',cur:17},
  {kw:"iot device security",cat:"NAC",funnel:"TOFU",sv:1000,prev:'1',cur:25},
  {kw:"Sase Definition",cat:"SASE",funnel:"TOFU",sv:1000,prev:'1',cur:22},
  {kw:"what is CSPM",cat:"Cloud Security",funnel:"TOFU",sv:1000,prev:'8',cur:47},
  {kw:"cloud security software",cat:"Cloud Security",funnel:"MOFU",sv:1000,prev:'1',cur:56},
  {kw:"cloud security monitoring",cat:"Cloud Security",funnel:"TOFU",sv:1000,prev:'27',cur:27},
  {kw:"how can generative ai be used in cybersecurity",cat:"AI Cybersecurity",funnel:"TOFU",sv:880,prev:'-',cur:12},
  {kw:"quantum security",cat:"Quantum Security",funnel:"TOFU",sv:880,prev:'20',cur:22},
  {kw:"sd wan managed services",cat:"SD-WAN",funnel:"TOFU",sv:880,prev:'21',cur:49},
  {kw:"Generative ai security",cat:"AI Cybersecurity",funnel:"TOFU",sv:720,prev:'19',cur:19},
  {kw:"what does deepfake mean",cat:"AI Cybersecurity",funnel:"TOFU",sv:720,prev:'15',cur:21},
  {kw:"ai security companies",cat:"AI Cybersecurity",funnel:"BOFU",sv:720,prev:'13',cur:21},
  {kw:"access control services",cat:"NAC",funnel:"TOFU",sv:720,prev:'1',cur:11},
  {kw:"small business firewall",cat:"NGFW",funnel:"BOFU",sv:720,prev:'20',cur:15},
  {kw:"what is operational technology",cat:"OT Security",funnel:"MOFU",sv:720,prev:'23',cur:12},
  {kw:"what is zero trust network access",cat:"Zero Trust",funnel:"TOFU",sv:720,prev:'27',cur:63},
  {kw:"cloud security benefits",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'1',cur:21},
  {kw:"cloud security benefits",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'1',cur:21},
  {kw:"cnapp tools",cat:"Cloud Security",funnel:"MOFU",sv:720,prev:'1',cur:12},
  {kw:"cnapp security",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'1',cur:21},
  {kw:"cloud security products",cat:"Cloud Security",funnel:"MOFU",sv:720,prev:'1',cur:14},
  {kw:"cloud security controls",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'27',cur:37},
  {kw:"utm firewall",cat:"NGFW",funnel:"TOFU",sv:590,prev:'18',cur:20},
  {kw:"zero trust networking",cat:"Zero Trust",funnel:"TOFU",sv:590,prev:'101',cur:20},
  {kw:"SECaaS",cat:"SecOps",funnel:"TOFU",sv:590,prev:'1',cur:11},
  {kw:"what is cloud security posture management",cat:"Cloud Security",funnel:"TOFU",sv:590,prev:'-',cur:14},
  {kw:"cloud security platforms",cat:"Cloud Security",funnel:"MOFU",sv:590,prev:'1',cur:36},
  {kw:"artificial intelligence data center",cat:"AI Cybersecurity",funnel:"TOFU",sv:480,prev:'28',cur:53},
  {kw:"ot technology",cat:"OT Security",funnel:"MOFU",sv:480,prev:'1',cur:11},
  {kw:"ot security solutions",cat:"OT Security",funnel:"BOFU",sv:480,prev:'1',cur:28},
  {kw:"Sase Platform",cat:"SASE",funnel:"TOFU",sv:480,prev:'1',cur:12},
  {kw:"managed sd wan solutions",cat:"SD-WAN",funnel:"TOFU",sv:480,prev:'1',cur:23},
  {kw:"cloud security definition",cat:"Cloud Security",funnel:"TOFU",sv:480,prev:'5',cur:11},
  {kw:"cspm meaning",cat:"Cloud Security",funnel:"TOFU",sv:480,prev:'15',cur:13},
  {kw:"CSPM solutions",cat:"Cloud Security",funnel:"MOFU",sv:480,prev:'12',cur:23},
  {kw:"cloud workload security",cat:"Cloud Security",funnel:"TOFU",sv:480,prev:'1',cur:19},
  {kw:"cloud security vendors",cat:"Cloud Security",funnel:"BOFU",sv:480,prev:'11',cur:12},
  {kw:"ai security systems",cat:"AI Cybersecurity",funnel:"MOFU",sv:390,prev:'1',cur:15},
  {kw:"nac solutions",cat:"NAC",funnel:"BOFU",sv:390,prev:'24',cur:37},
  {kw:"security firewall",cat:"NGFW",funnel:"TOFU",sv:390,prev:'13',cur:19},
  {kw:"security firewall",cat:"NGFW",funnel:"TOFU",sv:390,prev:'13',cur:19},
  {kw:"layer 7 firewall",cat:"NGFW",funnel:"TOFU",sv:390,prev:'52',cur:32},
  {kw:"next generation firewall ngfw",cat:"NGFW",funnel:"TOFU",sv:390,prev:'1',cur:23},
  {kw:"operational technology cyber security",cat:"OT Security",funnel:"TOFU",sv:390,prev:'27',cur:18},
  {kw:"ot network security",cat:"OT Security",funnel:"MOFU",sv:390,prev:'1',cur:11},
  {kw:"ot environment",cat:"OT Security",funnel:"MOFU",sv:390,prev:'1',cur:22},
  {kw:"quantum safe encryption",cat:"Quantum Security",funnel:"TOFU",sv:390,prev:'53',cur:14},
  {kw:"Sase Services",cat:"SASE",funnel:"TOFU",sv:390,prev:'1',cur:13},
  {kw:"sd wan technology",cat:"SD-WAN",funnel:"TOFU",sv:390,prev:'22',cur:16},
  {kw:"iot network security",cat:"NAC",funnel:"TOFU",sv:320,prev:'1',cur:41},
  {kw:"iot network security",cat:"NAC",funnel:"TOFU",sv:320,prev:'1',cur:41},
  {kw:"business firewall",cat:"NGFW",funnel:"BOFU",sv:320,prev:'1',cur:20},
  {kw:"Sase Network",cat:"SASE",funnel:"TOFU",sv:320,prev:'1',cur:17},
  {kw:"cnapp solutions",cat:"Cloud Security",funnel:"MOFU",sv:320,prev:'1',cur:21},
  {kw:"cloud application security best practices",cat:"Cloud Security",funnel:"TOFU",sv:320,prev:'1',cur:22},
  {kw:"cloud security strategies",cat:"Cloud Security",funnel:"TOFU",sv:320,prev:'3',cur:19},
  {kw:"Sase Network Security",cat:"SASE",funnel:"TOFU",sv:260,prev:'1',cur:36},
  {kw:"ethernet switching",cat:"Top Opportunities",funnel:"TOFU",sv:260,prev:'9',cur:16},
  {kw:"ztna security",cat:"Zero Trust",funnel:"TOFU",sv:260,prev:'19',cur:49},
  {kw:"zero trust edge",cat:"Zero Trust",funnel:"TOFU",sv:260,prev:'1',cur:80},
  {kw:"SIEM benefits",cat:"SecOps",funnel:"TOFU",sv:260,prev:'-',cur:16},
  {kw:"What is Security as a Service",cat:"SecOps",funnel:"TOFU",sv:260,prev:'12',cur:19},
  {kw:"CSPM vs CWPP",cat:"Cloud Security",funnel:"MOFU",sv:260,prev:'-',cur:21},
  {kw:"CWPP vs CSPM",cat:"Cloud Security",funnel:"MOFU",sv:260,prev:'16',cur:17},
  {kw:"CDR security",cat:"Cloud Security",funnel:"TOFU",sv:260,prev:'1',cur:33},
  {kw:"ai driven security",cat:"AI Cybersecurity",funnel:"MOFU",sv:210,prev:'30',cur:16},
  {kw:"perimeter firewall",cat:"NGFW",funnel:"TOFU",sv:210,prev:'1',cur:14},
  {kw:"cloud firewall service",cat:"NGFW",funnel:"TOFU",sv:210,prev:'1',cur:15},
  {kw:"ot security companies",cat:"OT Security",funnel:"BOFU",sv:210,prev:'1',cur:24},
  {kw:"harvest now decrypt later",cat:"Quantum Security",funnel:"TOFU",sv:210,prev:'20',cur:16},
  {kw:"what is a security operations center",cat:"SecOps",funnel:"TOFU",sv:210,prev:'-',cur:24},
  {kw:"cloud native application security",cat:"Cloud Security",funnel:"TOFU",sv:210,prev:'-',cur:11},
  {kw:"how to secure iot devices",cat:"NAC",funnel:"TOFU",sv:170,prev:'12',cur:26},
  {kw:"hardware vs software firewall",cat:"NGFW",funnel:"TOFU",sv:170,prev:'1',cur:11},
  {kw:"quantum computing security",cat:"Quantum Security",funnel:"TOFU",sv:170,prev:'1',cur:32},
  {kw:"sd wan over mpls",cat:"SD-WAN",funnel:"TOFU",sv:170,prev:'1',cur:48},
  {kw:"cloud firewall service",cat:"Cloud Security",funnel:"MOFU",sv:170,prev:'1',cur:15},
  {kw:"what is ot cybersecurity",cat:"OT Security",funnel:"MOFU",sv:140,prev:'30',cur:23},
  {kw:"ics/ot",cat:"OT Security",funnel:"TOFU",sv:140,prev:'55',cur:44},
  {kw:"best ot security for critical infrastructure",cat:"OT Security",funnel:"BOFU",sv:140,prev:'19',cur:24},
  {kw:"cloud sd wan",cat:"SD-WAN",funnel:"MOFU",sv:140,prev:'4',cur:27},
  {kw:"business sd wan",cat:"SD-WAN",funnel:"MOFU",sv:140,prev:'5',cur:20},
  {kw:"VPN vs ZTNA",cat:"Zero Trust",funnel:"TOFU",sv:140,prev:'14',cur:14},
  {kw:"security operations metrics",cat:"SecOps",funnel:"TOFU",sv:140,prev:'1',cur:62},
  {kw:"SOAR playbooks",cat:"SecOps",funnel:"TOFU",sv:140,prev:'1',cur:11},
  {kw:"SecOps automation",cat:"SecOps",funnel:"MOFU",sv:140,prev:'13',cur:25},
  {kw:"SecOps automation",cat:"SecOps",funnel:"MOFU",sv:140,prev:'13',cur:25},
  {kw:"cloud based network security",cat:"Cloud Security",funnel:"TOFU",sv:140,prev:'10',cur:28},
  {kw:"cloud security posture management solutions",cat:"Cloud Security",funnel:"MOFU",sv:140,prev:'-',cur:29},
  {kw:"CWPP meaning",cat:"Cloud Security",funnel:"TOFU",sv:140,prev:'1',cur:20},
  {kw:"ai data center architecture",cat:"AI Cybersecurity",funnel:"MOFU",sv:110,prev:'22',cur:40},
  {kw:"ot security monitoring",cat:"OT Security",funnel:"TOFU",sv:110,prev:'21',cur:19},
  {kw:"quantum readiness",cat:"Quantum Security",funnel:"TOFU",sv:110,prev:'60',cur:37},
  {kw:"cloud managed sd wan",cat:"SD-WAN",funnel:"MOFU",sv:110,prev:'39',cur:61},
  {kw:"how to reduce MTTR",cat:"SecOps",funnel:"TOFU",sv:110,prev:'1',cur:32},
  {kw:"cnapp cloud security",cat:"Cloud Security",funnel:"TOFU",sv:110,prev:'1',cur:16},
  {kw:"ot network architecture",cat:"OT Security",funnel:"MOFU",sv:90,prev:'1',cur:32},
  {kw:"ot networking",cat:"OT Security",funnel:"MOFU",sv:90,prev:'20',cur:17},
  {kw:"ot cybersecurity vendors",cat:"OT Security",funnel:"BOFU",sv:90,prev:'10',cur:12},
  {kw:"Sd-Wan Vs Sase",cat:"SASE",funnel:"TOFU",sv:90,prev:'1',cur:14},
  {kw:"sd wan requirements",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'22',cur:47},
  {kw:"is sd wan better than mpls",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'1',cur:13},
  {kw:"sd wan vs mpls cost comparison",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'1',cur:21},
  {kw:"sd wan with mpls",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'1',cur:17},
  {kw:"cloud infrastructure components",cat:"Cloud Security",funnel:"TOFU",sv:90,prev:'-',cur:14},
  {kw:"cloud security risk management",cat:"Cloud Security",funnel:"TOFU",sv:90,prev:'43',cur:43},
  {kw:"what is deepfake ai",cat:"AI Cybersecurity",funnel:"TOFU",sv:70,prev:'1',cur:26},
  {kw:"adoption of ai for cybersecurity",cat:"AI Cybersecurity",funnel:"MOFU",sv:70,prev:'1',cur:34},
  {kw:"security for iot devices",cat:"NAC",funnel:"TOFU",sv:70,prev:'10',cur:22},
  {kw:"layer 3 firewall",cat:"NGFW",funnel:"BOFU",sv:70,prev:'-',cur:27},
  {kw:"next gen firewall services",cat:"NGFW",funnel:"MOFU",sv:70,prev:'1',cur:21},
  {kw:"features of next generation firewall",cat:"NGFW",funnel:"MOFU",sv:70,prev:'1',cur:21},
  {kw:"ot security framework",cat:"OT Security",funnel:"TOFU",sv:70,prev:'23',cur:11},
  {kw:"industrial ot cybersecurity",cat:"OT Security",funnel:"MOFU",sv:70,prev:'22',cur:24},
  {kw:"operational technology examples",cat:"OT Security",funnel:"MOFU",sv:70,prev:'1',cur:20},
  {kw:"what is zero trust networking",cat:"Zero Trust",funnel:"TOFU",sv:70,prev:'16',cur:68},
  {kw:"cloud infrastructure architecture",cat:"Cloud Security",funnel:"TOFU",sv:70,prev:'-',cur:24},
  {kw:"cnapp platform",cat:"Cloud Security",funnel:"MOFU",sv:70,prev:'5',cur:13},
  {kw:"cnapp platform",cat:"Cloud Security",funnel:"MOFU",sv:70,prev:'5',cur:13},
  {kw:"public cloud security solutions",cat:"Cloud Security",funnel:"MOFU",sv:70,prev:'1',cur:23},
  {kw:"cloud security measures",cat:"Cloud Security",funnel:"TOFU",sv:70,prev:'1',cur:16},
  {kw:"ai automation in cybersecurity",cat:"AI Cybersecurity",funnel:"MOFU",sv:50,prev:'4',cur:24},
  {kw:"network access control benefits",cat:"NAC",funnel:"TOFU",sv:50,prev:'4',cur:21},
  {kw:"cyber security in iot devices",cat:"NAC",funnel:"TOFU",sv:50,prev:'32',cur:31},
  {kw:"what is utm firewall",cat:"NGFW",funnel:"TOFU",sv:50,prev:'23',cur:26},
  {kw:"benefits of firewall security",cat:"NGFW",funnel:"TOFU",sv:50,prev:'1',cur:21},
  {kw:"wan cost",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'22',cur:15},
  {kw:"difference between sdn and sd wan",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'78',cur:66},
  {kw:"cloud security types",cat:"Cloud Security",funnel:"TOFU",sv:50,prev:'6',cur:18},
  {kw:"CWPP tools",cat:"Cloud Security",funnel:"MOFU",sv:50,prev:'-',cur:29},
  {kw:"application security on cloud",cat:"Cloud Security",funnel:"TOFU",sv:50,prev:'1',cur:19},
  {kw:"how to improve cloud security",cat:"Cloud Security",funnel:"TOFU",sv:50,prev:'3',cur:29},
  {kw:"network access control policy",cat:"NAC",funnel:"TOFU",sv:40,prev:'21',cur:18},
  {kw:"firewall defined",cat:"NGFW",funnel:"TOFU",sv:40,prev:'19',cur:48},
  {kw:"what is next generation firewalls",cat:"NGFW",funnel:"TOFU",sv:40,prev:'1',cur:21},
  {kw:"next generation firewall security",cat:"NGFW",funnel:"MOFU",sv:40,prev:'1',cur:19},
  {kw:"quantum security solutions",cat:"Quantum Security",funnel:"TOFU",sv:40,prev:'1',cur:25},
  {kw:"Ai Sase",cat:"SASE",funnel:"MOFU",sv:40,prev:'1',cur:19},
  {kw:"sd wan security issues",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'1',cur:15},
  {kw:"sd wan replace mpls",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'9',cur:36},
  {kw:"mpls vs hybrid wan",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'1',cur:48},
  {kw:"secops solutions",cat:"SecOps",funnel:"MOFU",sv:40,prev:'-',cur:11},
  {kw:"what is nac security",cat:"NAC",funnel:"TOFU",sv:30,prev:'1',cur:24},
  {kw:"advantages to next generation firewalls",cat:"NGFW",funnel:"MOFU",sv:30,prev:'1',cur:36},
  {kw:"nexgen firewall",cat:"NGFW",funnel:"BOFU",sv:30,prev:'24',cur:22},
  {kw:"what is the next generation firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:21},
  {kw:"next generation firewall features list",cat:"NGFW",funnel:"MOFU",sv:30,prev:'1',cur:23},
  {kw:"next generation firewall software",cat:"NGFW",funnel:"MOFU",sv:30,prev:'27',cur:26},
  {kw:"difference between next generation firewall and standard firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'8',cur:22},
  {kw:"advantages of hardware firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:26},
  {kw:"advantages to next generation firewall",cat:"NGFW",funnel:"MOFU",sv:30,prev:'21',cur:23},
  {kw:"sd wan vs. mpls",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:12},
  {kw:"why use sd wan",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:28},
  {kw:"sdn wan vs mpls",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:23},
  {kw:"sd wan hardware vendors",cat:"SD-WAN",funnel:"BOFU",sv:30,prev:'1',cur:25},
  {kw:"sd wan vs vpls",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:38},
  {kw:"what is the difference between wan and mpls",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:46},
  {kw:"sd wan multi cloud",cat:"SD-WAN",funnel:"BOFU",sv:30,prev:'3',cur:22},
  {kw:"secops vs soc",cat:"SecOps",funnel:"MOFU",sv:30,prev:'-',cur:29},
  {kw:"cloud application protection",cat:"Cloud Security",funnel:"TOFU",sv:30,prev:'-',cur:23},
  {kw:"deepfake ai technology",cat:"AI Cybersecurity",funnel:"MOFU",sv:20,prev:'1',cur:29},
  {kw:"network access control technologies",cat:"NAC",funnel:"TOFU",sv:20,prev:'1',cur:12},
  {kw:"how to secure iot network",cat:"NAC",funnel:"TOFU",sv:20,prev:'20',cur:22},
  {kw:"transparent firewalls",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:19},
  {kw:"layer 2 firewall",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:12},
  {kw:"add a next generation firewall",cat:"NGFW",funnel:"BOFU",sv:20,prev:'1',cur:21},
  {kw:"next generation firewalls ngfw",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:21},
  {kw:"ngfw firewall features",cat:"NGFW",funnel:"MOFU",sv:20,prev:'1',cur:21},
  {kw:"ngfw tools",cat:"NGFW",funnel:"MOFU",sv:20,prev:'1',cur:24},
  {kw:"sd wan security measure",cat:"SD-WAN",funnel:"MOFU",sv:20,prev:'1',cur:15},
  {kw:"Security playbooks",cat:"SecOps",funnel:"TOFU",sv:20,prev:'14',cur:15},
  {kw:"secops services",cat:"SecOps",funnel:"BOFU",sv:20,prev:'8',cur:56},
  {kw:"cloud network security solutions",cat:"Cloud Security",funnel:"MOFU",sv:20,prev:'18',cur:37},
  {kw:"cwpp definition",cat:"Cloud Security",funnel:"TOFU",sv:20,prev:'1',cur:32},
  {kw:"SECaaS benefits",cat:"SecOps",funnel:"TOFU",sv:10,prev:'10',cur:42},
  {kw:"cloud network protection",cat:"Cloud Security",funnel:"TOFU",sv:10,prev:'24',cur:30},
  {kw:"what companies provide ai security platforms",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'16',cur:12},
  {kw:"SECaaS solutions",cat:"SecOps",funnel:"MOFU",sv:0,prev:'-',cur:21},
  {kw:"SecOps use cases",cat:"SecOps",funnel:"TOFU",sv:0,prev:'26',cur:26},
  {kw:"cloud network security challenges",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'14',cur:16},
  {kw:"cwpp features",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'5',cur:20},
  {kw:"cloud security for applications",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'60',cur:23},
  {kw:"cloud workload threat detection",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:25},
  {kw:"cloud detection and response capabilities",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'15',cur:22},
];

const NOT_RANKING:KwRow[] = [
  {kw:"quantum computing",cat:"Quantum Security",funnel:"TOFU",sv:74000,prev:'-',cur:'-'},
  {kw:"what is phishing",cat:"Top Opportunities",funnel:"TOFU",sv:74000,prev:'-',cur:'-'},
  {kw:"iam",cat:"Top Opportunities",funnel:"TOFU",sv:33100,prev:'23',cur:'-'},
  {kw:"iot",cat:"Top Opportunities",funnel:"TOFU",sv:27100,prev:'25',cur:'-'},
  {kw:"phishing definition",cat:"Top Opportunities",funnel:"TOFU",sv:27100,prev:'24',cur:'-'},
  {kw:"encryption",cat:"Top Opportunities",funnel:"TOFU",sv:22200,prev:'22',cur:'-'},
  {kw:"internet of things",cat:"Top Opportunities",funnel:"TOFU",sv:22200,prev:'-',cur:'-'},
  {kw:"quantum cryptography",cat:"Quantum Security",funnel:"TOFU",sv:18100,prev:'43',cur:'-'},
  {kw:"saml",cat:"Top Opportunities",funnel:"TOFU",sv:18100,prev:'22',cur:'-'},
  {kw:"multi factor authentication",cat:"Top Opportunities",funnel:"TOFU",sv:14800,prev:'28',cur:'-'},
  {kw:"two factor authentication",cat:"Top Opportunities",funnel:"TOFU",sv:12100,prev:'19',cur:'-'},
  {kw:"what is a proxy",cat:"Top Opportunities",funnel:"TOFU",sv:12100,prev:'21',cur:'-'},
  {kw:"phishing email",cat:"Top Opportunities",funnel:"TOFU",sv:9900,prev:'-',cur:'-'},
  {kw:"soar meaning",cat:"SecOps",funnel:"TOFU",sv:9900,prev:'-',cur:'-'},
  {kw:"ai governance",cat:"AI Cybersecurity",funnel:"TOFU",sv:8100,prev:'-',cur:'-'},
  {kw:"post-quantum cryptography",cat:"Quantum Security",funnel:"TOFU",sv:8100,prev:'31',cur:'-'},
  {kw:"malware definition",cat:"Top Opportunities",funnel:"TOFU",sv:8100,prev:'22',cur:'-'},
  {kw:"MTTR",cat:"SecOps",funnel:"TOFU",sv:6600,prev:'-',cur:'-'},
  {kw:"aiops",cat:"AI Cybersecurity",funnel:"TOFU",sv:5400,prev:'36',cur:'-'},
  {kw:"frontier ai",cat:"AI Cybersecurity",funnel:"TOFU",sv:3600,prev:'-',cur:'-'},
  {kw:"ai in risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:3600,prev:'-',cur:'-'},
  {kw:"ai risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:3600,prev:'-',cur:'-'},
  {kw:"network firewall",cat:"NGFW",funnel:"TOFU",sv:3600,prev:'33',cur:'-'},
  {kw:"network firewall",cat:"Top Opportunities",funnel:"TOFU",sv:3600,prev:'33',cur:'-'},
  {kw:"security operations center",cat:"SecOps",funnel:"TOFU",sv:3600,prev:'15',cur:'-'},
  {kw:"security operations center",cat:"SecOps",funnel:"TOFU",sv:3600,prev:'15',cur:'-'},
  {kw:"SOC team",cat:"SecOps",funnel:"TOFU",sv:3600,prev:'-',cur:'-'},
  {kw:"ai governance framework",cat:"AI Cybersecurity",funnel:"TOFU",sv:2900,prev:'-',cur:'-'},
  {kw:"identity access management",cat:"NAC",funnel:"TOFU",sv:2900,prev:'25',cur:'-'},
  {kw:"wide area network",cat:"SD-WAN",funnel:"TOFU",sv:2900,prev:'19',cur:'-'},
  {kw:"ai adoption",cat:"AI Cybersecurity",funnel:"TOFU",sv:2400,prev:'21',cur:'-'},
  {kw:"ai cybersecurity tools",cat:"AI Cybersecurity",funnel:"BOFU",sv:2400,prev:'25',cur:'-'},
  {kw:"list of ai cybersecurity tools",cat:"AI Cybersecurity",funnel:"BOFU",sv:2400,prev:'-',cur:'-'},
  {kw:"bring your own device",cat:"NAC",funnel:"TOFU",sv:2400,prev:'-',cur:'-'},
  {kw:"what is sd-wan",cat:"SD-WAN",funnel:"TOFU",sv:2400,prev:'27',cur:'-'},
  {kw:"soar definition",cat:"SecOps",funnel:"TOFU",sv:2400,prev:'-',cur:'-'},
  {kw:"aiops tools",cat:"AI Cybersecurity",funnel:"BOFU",sv:1900,prev:'-',cur:'-'},
  {kw:"iam identity access management",cat:"NAC",funnel:"TOFU",sv:1900,prev:'21',cur:'-'},
  {kw:"PQC",cat:"Quantum Security",funnel:"TOFU",sv:1900,prev:'26',cur:'-'},
  {kw:"SOC services",cat:"SecOps",funnel:"MOFU",sv:1900,prev:'-',cur:'-'},
  {kw:"Continuous threat exposure management",cat:"SecOps",funnel:"TOFU",sv:1900,prev:'24',cur:'-'},
  {kw:"ai security solutions",cat:"AI Cybersecurity",funnel:"BOFU",sv:1600,prev:'-',cur:'-'},
  {kw:"ai cybersecurity risks",cat:"AI Cybersecurity",funnel:"TOFU",sv:1600,prev:'22',cur:'-'},
  {kw:"Security automation",cat:"SecOps",funnel:"MOFU",sv:1600,prev:'-',cur:'-'},
  {kw:"Security automation",cat:"SecOps",funnel:"MOFU",sv:1600,prev:'-',cur:'-'},
  {kw:"aiops platforms",cat:"AI Cybersecurity",funnel:"BOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"ai risk management framework",cat:"AI Cybersecurity",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"ai risk assessment",cat:"AI Cybersecurity",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"access control security",cat:"NAC",funnel:"TOFU",sv:1300,prev:'9',cur:'-'},
  {kw:"waf security",cat:"NGFW",funnel:"TOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"sd wan meaning",cat:"SD-WAN",funnel:"TOFU",sv:1300,prev:'1',cur:'-'},
  {kw:"what is zero trust architecture",cat:"Zero Trust",funnel:"TOFU",sv:1300,prev:'26',cur:'-'},
  {kw:"MTTD",cat:"SecOps",funnel:"TOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"Incident response automation",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"SIEM vs SOAR",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"Incident response automation",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"incident response automation",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:'-'},
  {kw:"ai adoption framework",cat:"AI Cybersecurity",funnel:"MOFU",sv:1000,prev:'-',cur:'-'},
  {kw:"quantum key distribution",cat:"Quantum Security",funnel:"TOFU",sv:1000,prev:'-',cur:'-'},
  {kw:"Security orchestration automation and response",cat:"SecOps",funnel:"TOFU",sv:1000,prev:'-',cur:'-'},
  {kw:"SOAR vs SIEM",cat:"SecOps",funnel:"MOFU",sv:1000,prev:'-',cur:'-'},
  {kw:"Cloud SIEM",cat:"SecOps",funnel:"TOFU",sv:1000,prev:'-',cur:'-'},
  {kw:"ai red teaming",cat:"AI Cybersecurity",funnel:"TOFU",sv:880,prev:'21',cur:'-'},
  {kw:"ai operations",cat:"AI Cybersecurity",funnel:"MOFU",sv:880,prev:'-',cur:'-'},
  {kw:"ai cybersecurity solutions",cat:"AI Cybersecurity",funnel:"BOFU",sv:880,prev:'1',cur:'-'},
  {kw:"QKD",cat:"Quantum Security",funnel:"TOFU",sv:880,prev:'19',cur:'-'},
  {kw:"ai security definition",cat:"AI Cybersecurity",funnel:"TOFU",sv:720,prev:'26',cur:'-'},
  {kw:"how do deepfakes work",cat:"AI Cybersecurity",funnel:"TOFU",sv:720,prev:'30',cur:'-'},
  {kw:"enterprise ai adoption",cat:"AI Cybersecurity",funnel:"MOFU",sv:720,prev:'-',cur:'-'},
  {kw:"ai adoption challenges",cat:"AI Cybersecurity",funnel:"MOFU",sv:720,prev:'-',cur:'-'},
  {kw:"identity and access management system",cat:"NAC",funnel:"TOFU",sv:720,prev:'24',cur:'-'},
  {kw:"network firewalls",cat:"NGFW",funnel:"TOFU",sv:720,prev:'53',cur:'-'},
  {kw:"network firewalls",cat:"Top Opportunities",funnel:"TOFU",sv:720,prev:'53',cur:'-'},
  {kw:"ai siem",cat:"SecOps",funnel:"MOFU",sv:720,prev:'-',cur:'-'},
  {kw:"What is CTEM",cat:"SecOps",funnel:"TOFU",sv:720,prev:'13',cur:'-'},
  {kw:"cloud security framework",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'-',cur:'-'},
  {kw:"cloud incident response",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'-',cur:'-'},
  {kw:"ai prompt injection",cat:"AI Cybersecurity",funnel:"TOFU",sv:590,prev:'71',cur:'-'},
  {kw:"ai cybersecurity certification",cat:"AI Cybersecurity",funnel:"BOFU",sv:590,prev:'-',cur:'-'},
  {kw:"aiops software",cat:"AI Cybersecurity",funnel:"BOFU",sv:590,prev:'25',cur:'-'},
  {kw:"ai security software",cat:"AI Cybersecurity",funnel:"BOFU",sv:590,prev:'-',cur:'-'},
  {kw:"what is identity and access management",cat:"NAC",funnel:"TOFU",sv:590,prev:'20',cur:'-'},
  {kw:"access control devices",cat:"NAC",funnel:"BOFU",sv:590,prev:'-',cur:'-'},
  {kw:"sd wan providers",cat:"SD-WAN",funnel:"TOFU",sv:590,prev:'23',cur:'-'},
  {kw:"SOC tools",cat:"SecOps",funnel:"MOFU",sv:590,prev:'-',cur:'-'},
  {kw:"SOAR solutions",cat:"SecOps",funnel:"MOFU",sv:590,prev:'-',cur:'-'},
  {kw:"cnapp vs cspm",cat:"Cloud Security",funnel:"MOFU",sv:590,prev:'-',cur:'-'},
  {kw:"ai cybersecurity threats",cat:"AI Cybersecurity",funnel:"TOFU",sv:480,prev:'21',cur:'-'},
  {kw:"generative ai in cybersecurity",cat:"AI Cybersecurity",funnel:"MOFU",sv:480,prev:'1',cur:'-'},
  {kw:"ai adoption strategy",cat:"AI Cybersecurity",funnel:"MOFU",sv:480,prev:'21',cur:'-'},
  {kw:"quantum day",cat:"Quantum Security",funnel:"TOFU",sv:480,prev:'-',cur:'-'},
  {kw:"SOC automation",cat:"SecOps",funnel:"MOFU",sv:480,prev:'-',cur:'-'},
  {kw:"cloud web application firewall",cat:"Cloud Security",funnel:"MOFU",sv:480,prev:'-',cur:'-'},
  {kw:"ai siem",cat:"AI Cybersecurity",funnel:"MOFU",sv:390,prev:'-',cur:'-'},
  {kw:"ai security best practices",cat:"AI Cybersecurity",funnel:"MOFU",sv:390,prev:'-',cur:'-'},
  {kw:"sd wan vendors",cat:"SD-WAN",funnel:"MOFU",sv:390,prev:'22',cur:'-'},
  {kw:"SIEM use cases",cat:"SecOps",funnel:"TOFU",sv:390,prev:'-',cur:'-'},
  {kw:"artificial intelligence risk management framework",cat:"AI Cybersecurity",funnel:"MOFU",sv:320,prev:'-',cur:'-'},
  {kw:"network access control software",cat:"NAC",funnel:"TOFU",sv:320,prev:'28',cur:'-'},
  {kw:"SOC vs NOC",cat:"SecOps",funnel:"MOFU",sv:320,prev:'-',cur:'-'},
  {kw:"Security orchestration",cat:"SecOps",funnel:"MOFU",sv:320,prev:'-',cur:'-'},
  {kw:"SIEM vs XDR",cat:"SecOps",funnel:"MOFU",sv:320,prev:'-',cur:'-'},
  {kw:"CTEM framework",cat:"SecOps",funnel:"TOFU",sv:320,prev:'-',cur:'-'},
  {kw:"cloud based web application firewall",cat:"Cloud Security",funnel:"MOFU",sv:320,prev:'-',cur:'-'},
  {kw:"cloud security checklist",cat:"Cloud Security",funnel:"TOFU",sv:320,prev:'-',cur:'-'},
  {kw:"ai and risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:260,prev:'-',cur:'-'},
  {kw:"ai for risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:260,prev:'-',cur:'-'},
  {kw:"ai adoption by industry",cat:"AI Cybersecurity",funnel:"TOFU",sv:260,prev:'-',cur:'-'},
  {kw:"ai adoption statistics",cat:"AI Cybersecurity",funnel:"TOFU",sv:260,prev:'-',cur:'-'},
  {kw:"sd wan router",cat:"SD-WAN",funnel:"TOFU",sv:260,prev:'-',cur:'-'},
  {kw:"aiops vendors",cat:"AI Cybersecurity",funnel:"BOFU",sv:210,prev:'-',cur:'-'},
  {kw:"generative ai adoption",cat:"AI Cybersecurity",funnel:"MOFU",sv:210,prev:'83',cur:'-'},
  {kw:"preparing for ai adoption",cat:"AI Cybersecurity",funnel:"MOFU",sv:210,prev:'-',cur:'-'},
  {kw:"sd wan appliance",cat:"SD-WAN",funnel:"TOFU",sv:210,prev:'23',cur:'-'},
  {kw:"SOAR use cases",cat:"SecOps",funnel:"TOFU",sv:210,prev:'-',cur:'-'},
  {kw:"SIEM implementation",cat:"SecOps",funnel:"MOFU",sv:210,prev:'-',cur:'-'},
  {kw:"SOC automation tools",cat:"SecOps",funnel:"MOFU",sv:210,prev:'-',cur:'-'},
  {kw:"mean time to respond",cat:"SecOps",funnel:"TOFU",sv:210,prev:'-',cur:'-'},
  {kw:"generative ai for cybersecurity",cat:"AI Cybersecurity",funnel:"MOFU",sv:170,prev:'1',cur:'-'},
  {kw:"strategic ai adoption",cat:"AI Cybersecurity",funnel:"MOFU",sv:170,prev:'-',cur:'-'},
  {kw:"ai adoption in healthcare",cat:"AI Cybersecurity",funnel:"MOFU",sv:170,prev:'-',cur:'-'},
  {kw:"ai cyber security companies",cat:"AI Cybersecurity",funnel:"BOFU",sv:170,prev:'30',cur:'-'},
  {kw:"firewall setup",cat:"NGFW",funnel:"TOFU",sv:170,prev:'21',cur:'-'},
  {kw:"what is PQC",cat:"Quantum Security",funnel:"TOFU",sv:170,prev:'50',cur:'-'},
  {kw:"ai security frameworks",cat:"AI Cybersecurity",funnel:"MOFU",sv:140,prev:'-',cur:'-'},
  {kw:"ai cybersecurity incidents",cat:"AI Cybersecurity",funnel:"TOFU",sv:140,prev:'37',cur:'-'},
  {kw:"aiops definition",cat:"AI Cybersecurity",funnel:"TOFU",sv:140,prev:'47',cur:'-'},
  {kw:"aiops meaning",cat:"AI Cybersecurity",funnel:"TOFU",sv:140,prev:'31',cur:'-'},
  {kw:"aiops monitoring",cat:"AI Cybersecurity",funnel:"MOFU",sv:140,prev:'25',cur:'-'},
  {kw:"artificial intelligence risk management",cat:"AI Cybersecurity",funnel:"TOFU",sv:140,prev:'-',cur:'-'},
  {kw:"ai adoption rate",cat:"AI Cybersecurity",funnel:"TOFU",sv:140,prev:'-',cur:'-'},
  {kw:"access control list in networking",cat:"NAC",funnel:"TOFU",sv:140,prev:'21',cur:'-'},
  {kw:"how to setup a firewall",cat:"NGFW",funnel:"TOFU",sv:140,prev:'22',cur:'-'},
  {kw:"operational technology definition",cat:"OT Security",funnel:"MOFU",sv:140,prev:'19',cur:'-'},
  {kw:"ot vulnerabilities",cat:"OT Security",funnel:"TOFU",sv:140,prev:'19',cur:'-'},
  {kw:"ot cyber security companies",cat:"OT Security",funnel:"BOFU",sv:140,prev:'32',cur:'-'},
  {kw:"Cryptographic Agility",cat:"Quantum Security",funnel:"TOFU",sv:140,prev:'1',cur:'-'},
  {kw:"sdn in the wan",cat:"SD-WAN",funnel:"TOFU",sv:140,prev:'1',cur:'-'},
  {kw:"CTEM vs vulnerability management",cat:"SecOps",funnel:"MOFU",sv:140,prev:'-',cur:'-'},
  {kw:"ai secops",cat:"AI Cybersecurity",funnel:"MOFU",sv:110,prev:'-',cur:'-'},
  {kw:"risks of ai in cybersecurity",cat:"AI Cybersecurity",funnel:"TOFU",sv:110,prev:'21',cur:'-'},
  {kw:"enterprise aiops",cat:"AI Cybersecurity",funnel:"MOFU",sv:110,prev:'51',cur:'-'},
  {kw:"acl firewall",cat:"NAC",funnel:"TOFU",sv:110,prev:'-',cur:'-'},
  {kw:"acls security",cat:"NAC",funnel:"TOFU",sv:110,prev:'20',cur:'-'},
  {kw:"wan providers",cat:"SD-WAN",funnel:"TOFU",sv:110,prev:'28',cur:'-'},
  {kw:"top sd wan providers",cat:"SD-WAN",funnel:"BOFU",sv:110,prev:'-',cur:'-'},
  {kw:"SOC best practices",cat:"SecOps",funnel:"TOFU",sv:110,prev:'-',cur:'-'},
  {kw:"Security operations automation",cat:"SecOps",funnel:"MOFU",sv:110,prev:'-',cur:'-'},
  {kw:"CTEM solutions",cat:"SecOps",funnel:"MOFU",sv:110,prev:'1',cur:'-'},
  {kw:"CTEM tools",cat:"SecOps",funnel:"MOFU",sv:110,prev:'-',cur:'-'},
  {kw:"MTTR vs MTTD",cat:"SecOps",funnel:"MOFU",sv:110,prev:'-',cur:'-'},
  {kw:"aiops framework",cat:"AI Cybersecurity",funnel:"MOFU",sv:90,prev:'34',cur:'-'},
  {kw:"aiops capabilities",cat:"AI Cybersecurity",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"ai model risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"what is ai adoption",cat:"AI Cybersecurity",funnel:"TOFU",sv:90,prev:'1',cur:'-'},
  {kw:"enterprise ai adoption trends",cat:"AI Cybersecurity",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"network firewall price",cat:"NGFW",funnel:"BOFU",sv:90,prev:'19',cur:'-'},
  {kw:"next generation firewall appliance",cat:"NGFW",funnel:"BOFU",sv:90,prev:'7',cur:'-'},
  {kw:"sd wan vendors comparison",cat:"SD-WAN",funnel:"BOFU",sv:90,prev:'78',cur:'-'},
  {kw:"best sd wan providers",cat:"SD-WAN",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"best sd wan vendors",cat:"SD-WAN",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"security operations management",cat:"SecOps",funnel:"TOFU",sv:90,prev:'-',cur:'-'},
  {kw:"web application firewall cloud",cat:"Cloud Security",funnel:"MOFU",sv:90,prev:'-',cur:'-'},
  {kw:"ai impact on data centers",cat:"AI Cybersecurity",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"aiops trends",cat:"AI Cybersecurity",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"ai adoption in financial services",cat:"AI Cybersecurity",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"ot/ics cybersecurity",cat:"OT Security",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"best ot security companies",cat:"OT Security",funnel:"BOFU",sv:70,prev:'82',cur:'-'},
  {kw:"Crypto-Agility",cat:"Quantum Security",funnel:"TOFU",sv:70,prev:'1',cur:'-'},
  {kw:"NIST PQC standards",cat:"Quantum Security",funnel:"TOFU",sv:70,prev:'-',cur:'-'},
  {kw:"define sd wan",cat:"SD-WAN",funnel:"TOFU",sv:70,prev:'45',cur:'-'},
  {kw:"top sd wan vendors",cat:"SD-WAN",funnel:"BOFU",sv:70,prev:'-',cur:'-'},
  {kw:"sd wan visibility",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"sd wan automation",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'35',cur:'-'},
  {kw:"Security orchestration and automation",cat:"SecOps",funnel:"MOFU",sv:70,prev:'-',cur:'-'},
  {kw:"cloud network security best practices",cat:"Cloud Security",funnel:"TOFU",sv:70,prev:'-',cur:'-'},
  {kw:"what does aiops stand for",cat:"AI Cybersecurity",funnel:"TOFU",sv:50,prev:'21',cur:'-'},
  {kw:"what are aiops",cat:"AI Cybersecurity",funnel:"TOFU",sv:50,prev:'1',cur:'-'},
  {kw:"aiops networking",cat:"AI Cybersecurity",funnel:"MOFU",sv:50,prev:'22',cur:'-'},
  {kw:"what is ai risk management",cat:"AI Cybersecurity",funnel:"TOFU",sv:50,prev:'-',cur:'-'},
  {kw:"enterprise ai adoption challenges",cat:"AI Cybersecurity",funnel:"MOFU",sv:50,prev:'-',cur:'-'},
  {kw:"types of access control list",cat:"NAC",funnel:"TOFU",sv:50,prev:'23',cur:'-'},
  {kw:"sd wan appliances",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'-',cur:'-'},
  {kw:"leading sd wan vendors",cat:"SD-WAN",funnel:"MOFU",sv:50,prev:'-',cur:'-'},
  {kw:"soc teams",cat:"SecOps",funnel:"TOFU",sv:50,prev:'-',cur:'-'},
  {kw:"SOAR benefits",cat:"SecOps",funnel:"TOFU",sv:50,prev:'-',cur:'-'},
  {kw:"SIEM threat detection",cat:"SecOps",funnel:"TOFU",sv:50,prev:'-',cur:'-'},
  {kw:"SOC automation platform",cat:"SecOps",funnel:"MOFU",sv:50,prev:'-',cur:'-'},
  {kw:"ai security examples",cat:"AI Cybersecurity",funnel:"TOFU",sv:40,prev:'1',cur:'-'},
  {kw:"benefits of ai data center",cat:"AI Cybersecurity",funnel:"MOFU",sv:40,prev:'1',cur:'-'},
  {kw:"ai and machine learning for risk management",cat:"AI Cybersecurity",funnel:"MOFU",sv:40,prev:'-',cur:'-'},
  {kw:"nac service",cat:"NAC",funnel:"BOFU",sv:40,prev:'-',cur:'-'},
  {kw:"benefits of access control list",cat:"NAC",funnel:"TOFU",sv:40,prev:'23',cur:'-'},
  {kw:"configuration of firewall",cat:"NGFW",funnel:"TOFU",sv:40,prev:'20',cur:'-'},
  {kw:"how network firewall is different from application firewall",cat:"NGFW",funnel:"TOFU",sv:40,prev:'1',cur:'-'},
  {kw:"application firewall and network firewall",cat:"NGFW",funnel:"TOFU",sv:40,prev:'28',cur:'-'},
  {kw:"cyber security for operational technology",cat:"OT Security",funnel:"TOFU",sv:40,prev:'21',cur:'-'},
  {kw:"what is QKD",cat:"Quantum Security",funnel:"TOFU",sv:40,prev:'-',cur:'-'},
  {kw:"sd wan capabilities",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'18',cur:'-'},
  {kw:"Ai siem tools",cat:"SecOps",funnel:"MOFU",sv:40,prev:'-',cur:'-'},
  {kw:"SOC efficiency",cat:"SecOps",funnel:"TOFU",sv:40,prev:'1',cur:'-'},
  {kw:"security incident response metrics",cat:"SecOps",funnel:"TOFU",sv:40,prev:'-',cur:'-'},
  {kw:"cnapp components",cat:"Cloud Security",funnel:"TOFU",sv:40,prev:'-',cur:'-'},
  {kw:"cloud application security tools",cat:"Cloud Security",funnel:"MOFU",sv:40,prev:'-',cur:'-'},
  {kw:"cloud encryption software",cat:"Cloud Security",funnel:"MOFU",sv:40,prev:'-',cur:'-'},
  {kw:"ai data center trends",cat:"AI Cybersecurity",funnel:"MOFU",sv:30,prev:'-',cur:'-'},
  {kw:"nac security solution",cat:"NAC",funnel:"TOFU",sv:30,prev:'1',cur:'-'},
  {kw:"what is enterprise firewall",cat:"NGFW",funnel:"MOFU",sv:30,prev:'22',cur:'-'},
  {kw:"working of firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'47',cur:'-'},
  {kw:"how hardware firewall works",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:'-'},
  {kw:"next generation application firewall",cat:"NGFW",funnel:"BOFU",sv:30,prev:'46',cur:'-'},
  {kw:"ngfw products",cat:"NGFW",funnel:"BOFU",sv:30,prev:'1',cur:'-'},
  {kw:"secure web gateway vs next generation firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'35',cur:'-'},
  {kw:"ngfw layer 7 firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'37',cur:'-'},
  {kw:"ngfw vs ips",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:'-'},
  {kw:"5th generation firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'-',cur:'-'},
  {kw:"sd wan software defined wide area network",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:'-'},
  {kw:"sd wan data center",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'26',cur:'-'},
  {kw:"sd wan brands",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'19',cur:'-'},
  {kw:"Vulnerability exposure management",cat:"SecOps",funnel:"TOFU",sv:30,prev:'-',cur:'-'},
  {kw:"cloud security recommendations",cat:"Cloud Security",funnel:"TOFU",sv:30,prev:'1',cur:'-'},
  {kw:"cloud security threat detection",cat:"Cloud Security",funnel:"TOFU",sv:30,prev:'31',cur:'-'},
  {kw:"ai security for enterprise",cat:"AI Cybersecurity",funnel:"MOFU",sv:20,prev:'-',cur:'-'},
  {kw:"nac computer",cat:"NAC",funnel:"TOFU",sv:20,prev:'31',cur:'-'},
  {kw:"nac computer security",cat:"NAC",funnel:"TOFU",sv:20,prev:'20',cur:'-'},
  {kw:"cheap firewall",cat:"NGFW",funnel:"BOFU",sv:20,prev:'32',cur:'-'},
  {kw:"how firewall works in network",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:'-'},
  {kw:"difference between application level firewall and network level firewall",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:'-'},
  {kw:"branch office firewall",cat:"NGFW",funnel:"MOFU",sv:20,prev:'1',cur:'-'},
  {kw:"affordable firewall",cat:"NGFW",funnel:"BOFU",sv:20,prev:'41',cur:'-'},
  {kw:"Shor's and Grover's Algorithms",cat:"Quantum Security",funnel:"TOFU",sv:20,prev:'18',cur:'-'},
  {kw:"post quantum readiness",cat:"Quantum Security",funnel:"TOFU",sv:20,prev:'-',cur:'-'},
  {kw:"Quantum-Risk Assessment",cat:"Quantum Security",funnel:"MOFU",sv:20,prev:'18',cur:'-'},
  {kw:"sd wan ready",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'25',cur:'-'},
  {kw:"sd wan features comparison",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'19',cur:'-'},
  {kw:"MTTR in cybersecurity",cat:"SecOps",funnel:"TOFU",sv:20,prev:'-',cur:'-'},
  {kw:"best cloud encryption",cat:"Cloud Security",funnel:"BOFU",sv:20,prev:'-',cur:'-'},
  {kw:"cloud detection and response solution",cat:"Cloud Security",funnel:"MOFU",sv:20,prev:'-',cur:'-'},
  {kw:"ai cybersecurity providers",cat:"AI Cybersecurity",funnel:"BOFU",sv:10,prev:'26',cur:'-'},
  {kw:"top ai cybersecurity vendors",cat:"AI Cybersecurity",funnel:"BOFU",sv:10,prev:'24',cur:'-'},
  {kw:"acl access control lists",cat:"NAC",funnel:"TOFU",sv:10,prev:'1',cur:'-'},
  {kw:"cloud detection and response tools",cat:"Cloud Security",funnel:"MOFU",sv:10,prev:'-',cur:'-'},
  {kw:"cloud detection and response platform",cat:"Cloud Security",funnel:"MOFU",sv:10,prev:'-',cur:'-'},
  {kw:"gen ai security solutions",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'-',cur:'-'},
  {kw:"ai security use case",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'24',cur:'-'},
  {kw:"data center challenges in ai",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"deepfake ai examples",cat:"AI Cybersecurity",funnel:"TOFU",sv:0,prev:'20',cur:'-'},
  {kw:"deepfake ai best practices",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"deepfake ai challenges",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'30',cur:'-'},
  {kw:"deepfake ai risks",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'20',cur:'-'},
  {kw:"what industries benefit most from ai adoption",cat:"AI Cybersecurity",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"what frameworks guide successful ai adoption",cat:"AI Cybersecurity",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"ai security vendor",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'69',cur:'-'},
  {kw:"which are the top ai security companies",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'23',cur:'-'},
  {kw:"ai security platfrom",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'24',cur:'-'},
  {kw:"gen ai security platform",cat:"AI Cybersecurity",funnel:"BOFU",sv:0,prev:'-',cur:'-'},
  {kw:"what is quatum security",cat:"Quantum Security",funnel:"TOFU",sv:0,prev:'1',cur:'-'},
  {kw:"SOC workflow automation",cat:"SecOps",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"track soc metrics",cat:"SecOps",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"ai siem explained",cat:"SecOps",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"ai driven secops",cat:"SecOps",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"CSPM best practices",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"CSPM benefits",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"cloud application security risks",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'12',cur:'-'},
  {kw:"cspm defined",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"cloud workload protection platform benefits",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'3',cur:'-'},
  {kw:"CWPP best practices",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"cloud-native threat detection",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
  {kw:"automated cloud threat response",cat:"Cloud Security",funnel:"MOFU",sv:0,prev:'-',cur:'-'},
  {kw:"cloud detection and response benefits",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:'-'},
];

const AIO_KEYWORDS:KwRow[] = [
  {kw:"what is malware",cat:"Top Opportunities",funnel:"TOFU",sv:135000,prev:'1',cur:1},
  {kw:"phishing",cat:"Top Opportunities",funnel:"TOFU",sv:49500,prev:'33',cur:1},
  {kw:"malware",cat:"Top Opportunities",funnel:"TOFU",sv:40500,prev:'1',cur:1},
  {kw:"soc",cat:"SecOps",funnel:"TOFU",sv:40500,prev:'-',cur:1},
  {kw:"ddos",cat:"Top Opportunities",funnel:"TOFU",sv:33100,prev:'1',cur:1},
  {kw:"ddos attack",cat:"Top Opportunities",funnel:"TOFU",sv:18100,prev:'1',cur:1},
  {kw:"access control",cat:"NAC",funnel:"TOFU",sv:12100,prev:'1',cur:1},
  {kw:"oauth",cat:"Top Opportunities",funnel:"TOFU",sv:12100,prev:'1',cur:1},
  {kw:"access control",cat:"Top Opportunities",funnel:"TOFU",sv:12100,prev:'1',cur:1},
  {kw:"byod",cat:"NAC",funnel:"TOFU",sv:9900,prev:'1',cur:1},
  {kw:"web application firewall",cat:"NGFW",funnel:"TOFU",sv:9900,prev:'1',cur:1},
  {kw:"vpn service",cat:"Top Opportunities",funnel:"MOFU",sv:9900,prev:'-',cur:1},
  {kw:"byod",cat:"Top Opportunities",funnel:"TOFU",sv:9900,prev:'1',cur:1},
  {kw:"sdwan",cat:"SD-WAN",funnel:"TOFU",sv:6600,prev:'1',cur:1},
  {kw:"sdwan",cat:"Top Opportunities",funnel:"TOFU",sv:6600,prev:'1',cur:1},
  {kw:"encryption definition",cat:"Top Opportunities",funnel:"TOFU",sv:6600,prev:'22',cur:1},
  {kw:"iot security",cat:"OT Security",funnel:"TOFU",sv:5400,prev:'1',cur:1},
  {kw:"ztna",cat:"Zero Trust",funnel:"BOFU",sv:5400,prev:'1',cur:1},
  {kw:"CSPM",cat:"Cloud Security",funnel:"TOFU",sv:5400,prev:'1',cur:1},
  {kw:"cnapp",cat:"Cloud Security",funnel:"TOFU",sv:5400,prev:'1',cur:1},
  {kw:"ai cybersecurity",cat:"AI Cybersecurity",funnel:"TOFU",sv:4400,prev:'1',cur:1},
  {kw:"ngfw",cat:"NGFW",funnel:"BOFU",sv:4400,prev:'1',cur:1},
  {kw:"Sase Meaning",cat:"SASE",funnel:"TOFU",sv:4400,prev:'6',cur:1},
  {kw:"iot security",cat:"NAC",funnel:"TOFU",sv:3600,prev:'1',cur:1},
  {kw:"cloud infrastructure",cat:"Cloud Security",funnel:"TOFU",sv:3600,prev:'16',cur:1},
  {kw:"Secure Access Service Edge",cat:"SASE",funnel:"TOFU",sv:2900,prev:'1',cur:1},
  {kw:"zero trust network access",cat:"Zero Trust",funnel:"TOFU",sv:2900,prev:'1',cur:1},
  {kw:"secops",cat:"SecOps",funnel:"TOFU",sv:2400,prev:'1',cur:1},
  {kw:"cloud security tools",cat:"Cloud Security",funnel:"MOFU",sv:2400,prev:'1',cur:1},
  {kw:"cloud security tools",cat:"Cloud Security",funnel:"MOFU",sv:2400,prev:'1',cur:1},
  {kw:"what is iam",cat:"NAC",funnel:"TOFU",sv:1900,prev:'27',cur:1},
  {kw:"access control solutions",cat:"NAC",funnel:"BOFU",sv:1900,prev:'-',cur:1},
  {kw:"firewall settings",cat:"NGFW",funnel:"TOFU",sv:1900,prev:'1',cur:1},
  {kw:"what is sd wan",cat:"SD-WAN",funnel:"TOFU",sv:1900,prev:'57',cur:1},
  {kw:"SOC as a service",cat:"SecOps",funnel:"MOFU",sv:1900,prev:'1',cur:1},
  {kw:"cloud computing security",cat:"Cloud Security",funnel:"TOFU",sv:1900,prev:'1',cur:1},
  {kw:"cloud firewall",cat:"Cloud Security",funnel:"MOFU",sv:1900,prev:'1',cur:1},
  {kw:"Security Service Edge",cat:"SASE",funnel:"TOFU",sv:1600,prev:'1',cur:1},
  {kw:"software defined wan",cat:"SD-WAN",funnel:"TOFU",sv:1600,prev:'45',cur:1},
  {kw:"cloud infrastructure services",cat:"Cloud Security",funnel:"MOFU",sv:1600,prev:'1',cur:1},
  {kw:"cloud workload protection",cat:"Cloud Security",funnel:"TOFU",sv:1600,prev:'1',cur:1},
  {kw:"stateful firewall",cat:"NGFW",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"what is waf",cat:"NGFW",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"Sase Architecture",cat:"SASE",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"zero trust model",cat:"Zero Trust",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"zero trust security model",cat:"Zero Trust",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"SOAR platform",cat:"SecOps",funnel:"MOFU",sv:1300,prev:'-',cur:1},
  {kw:"cloud security risks",cat:"Cloud Security",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"cloud security risks",cat:"Cloud Security",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"cloud security risks",cat:"Cloud Security",funnel:"TOFU",sv:1300,prev:'1',cur:1},
  {kw:"what is access control",cat:"NAC",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"network access control solutions",cat:"NAC",funnel:"TOFU",sv:1000,prev:'23',cur:1},
  {kw:"waf meaning",cat:"NGFW",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"stateful vs stateless firewall",cat:"NGFW",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"stateful inspection firewall",cat:"NGFW",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"firewall as a service",cat:"NGFW",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"HNDL",cat:"Quantum Security",funnel:"TOFU",sv:1000,prev:'1',cur:2},
  {kw:"Sase Vs Sse",cat:"SASE",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"managed sd wan",cat:"SD-WAN",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"802.1 x",cat:"Top Opportunities",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"cloud workload protection platform",cat:"Cloud Security",funnel:"MOFU",sv:1000,prev:'1',cur:1},
  {kw:"cloud detection and response",cat:"Cloud Security",funnel:"TOFU",sv:1000,prev:'1',cur:1},
  {kw:"access control technologies",cat:"NAC",funnel:"MOFU",sv:880,prev:'1',cur:2},
  {kw:"internet of things security",cat:"NAC",funnel:"TOFU",sv:880,prev:'1',cur:1},
  {kw:"what is iot security",cat:"NAC",funnel:"TOFU",sv:880,prev:'1',cur:1},
  {kw:"sd wan vs mpls",cat:"SD-WAN",funnel:"TOFU",sv:880,prev:'1',cur:1},
  {kw:"what is ai security",cat:"AI Cybersecurity",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"artificial intelligence security",cat:"AI Cybersecurity",funnel:"MOFU",sv:720,prev:'1',cur:1},
  {kw:"access control lists",cat:"NAC",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"acl network",cat:"NAC",funnel:"TOFU",sv:720,prev:'-',cur:1},
  {kw:"bring your own device policy",cat:"NAC",funnel:"TOFU",sv:720,prev:'-',cur:1},
  {kw:"types of firewall",cat:"NGFW",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"stateless vs stateful firewall",cat:"NGFW",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"q-day",cat:"Quantum Security",funnel:"TOFU",sv:720,prev:'27',cur:1},
  {kw:"Sase Benefits",cat:"SASE",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"sd wan explained",cat:"SD-WAN",funnel:"TOFU",sv:720,prev:'21',cur:1},
  {kw:"sd wan security",cat:"SD-WAN",funnel:"MOFU",sv:720,prev:'1',cur:1},
  {kw:"zero trust access",cat:"Zero Trust",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"what is secops",cat:"SecOps",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"cloud encryption",cat:"Cloud Security",funnel:"TOFU",sv:720,prev:'1',cur:1},
  {kw:"how does a firewall work",cat:"NGFW",funnel:"TOFU",sv:590,prev:'1',cur:1},
  {kw:"proxy firewall",cat:"NGFW",funnel:"TOFU",sv:590,prev:'1',cur:1},
  {kw:"stateful firewall vs stateless firewall",cat:"NGFW",funnel:"TOFU",sv:590,prev:'1',cur:1},
  {kw:"Security as a Service providers",cat:"SecOps",funnel:"BOFU",sv:590,prev:'12',cur:1},
  {kw:"cloud app security",cat:"Cloud Security",funnel:"TOFU",sv:590,prev:'1',cur:1},
  {kw:"firewalls explained",cat:"NGFW",funnel:"TOFU",sv:480,prev:'23',cur:1},
  {kw:"Secure Access Service Edge SASE",cat:"SASE",funnel:"TOFU",sv:480,prev:'1',cur:1},
  {kw:"Sase Providers",cat:"SASE",funnel:"TOFU",sv:480,prev:'1',cur:1},
  {kw:"sd wan benefits",cat:"SD-WAN",funnel:"TOFU",sv:480,prev:'1',cur:1},
  {kw:"cnapp vendors",cat:"Cloud Security",funnel:"BOFU",sv:480,prev:'-',cur:1},
  {kw:"cloud based firewall",cat:"Cloud Security",funnel:"MOFU",sv:480,prev:'1',cur:1},
  {kw:"artificial intelligence for it operations",cat:"AI Cybersecurity",funnel:"MOFU",sv:390,prev:'1',cur:1},
  {kw:"network based firewall",cat:"NGFW",funnel:"TOFU",sv:390,prev:'1',cur:1},
  {kw:"ot security meaning",cat:"OT Security",funnel:"MOFU",sv:390,prev:'1',cur:1},
  {kw:"sd wan definition",cat:"SD-WAN",funnel:"TOFU",sv:390,prev:'21',cur:1},
  {kw:"cloud managed firewall",cat:"Cloud Security",funnel:"MOFU",sv:390,prev:'1',cur:1},
  {kw:"public cloud security",cat:"Cloud Security",funnel:"TOFU",sv:390,prev:'1',cur:1},
  {kw:"cloud threat detection",cat:"Cloud Security",funnel:"TOFU",sv:390,prev:'-',cur:1},
  {kw:"ai security threats",cat:"AI Cybersecurity",funnel:"TOFU",sv:320,prev:'30',cur:1},
  {kw:"access control definition",cat:"NAC",funnel:"TOFU",sv:320,prev:'1',cur:1},
  {kw:"stateless firewall",cat:"NGFW",funnel:"TOFU",sv:320,prev:'20',cur:1},
  {kw:"what is a network firewall",cat:"NGFW",funnel:"TOFU",sv:320,prev:'1',cur:1},
  {kw:"enterprise firewall",cat:"NGFW",funnel:"BOFU",sv:320,prev:'27',cur:1},
  {kw:"waf vs firewall",cat:"NGFW",funnel:"TOFU",sv:320,prev:'1',cur:1},
  {kw:"Sase Provider",cat:"SASE",funnel:"TOFU",sv:320,prev:'1',cur:1},
  {kw:"Sase Vendor",cat:"SASE",funnel:"TOFU",sv:320,prev:'1',cur:1},
  {kw:"fully managed sd wan",cat:"SD-WAN",funnel:"MOFU",sv:320,prev:'1',cur:1},
  {kw:"iam definition",cat:"NAC",funnel:"TOFU",sv:260,prev:'-',cur:1},
  {kw:"access control methods",cat:"NAC",funnel:"TOFU",sv:260,prev:'1',cur:1},
  {kw:"access control meaning",cat:"NAC",funnel:"TOFU",sv:260,prev:'1',cur:1},
  {kw:"what is a stateful firewall",cat:"NGFW",funnel:"TOFU",sv:260,prev:'20',cur:1},
  {kw:"benefits of sd wan",cat:"SD-WAN",funnel:"TOFU",sv:260,prev:'1',cur:1},
  {kw:"wan aggregation",cat:"SD-WAN",funnel:"TOFU",sv:260,prev:'1',cur:1},
  {kw:"software defined wide area network",cat:"SD-WAN",funnel:"TOFU",sv:260,prev:'21',cur:1},
  {kw:"sdn wan",cat:"SD-WAN",funnel:"TOFU",sv:260,prev:'-',cur:1},
  {kw:"acls networking",cat:"NAC",funnel:"TOFU",sv:210,prev:'-',cur:1},
  {kw:"network access control system",cat:"NAC",funnel:"TOFU",sv:210,prev:'1',cur:1},
  {kw:"nac network access",cat:"NAC",funnel:"TOFU",sv:210,prev:'1',cur:1},
  {kw:"how firewall works",cat:"NGFW",funnel:"TOFU",sv:210,prev:'22',cur:1},
  {kw:"firewall as a service providers",cat:"NGFW",funnel:"TOFU",sv:210,prev:'1',cur:1},
  {kw:"sd wan device",cat:"SD-WAN",funnel:"TOFU",sv:210,prev:'-',cur:1},
  {kw:"sd wan advantages",cat:"SD-WAN",funnel:"MOFU",sv:210,prev:'1',cur:1},
  {kw:"firewall price",cat:"NGFW",funnel:"BOFU",sv:170,prev:'25',cur:1},
  {kw:"ot security tools",cat:"OT Security",funnel:"TOFU",sv:170,prev:'1',cur:1},
  {kw:"Sase Vs Ztna",cat:"SASE",funnel:"TOFU",sv:170,prev:'1',cur:1},
  {kw:"Sase Vs Vpn",cat:"SASE",funnel:"TOFU",sv:170,prev:'1',cur:1},
  {kw:"Single Vendor Sase",cat:"SASE",funnel:"BOFU",sv:170,prev:'1',cur:1},
  {kw:"sd wan pricing",cat:"SD-WAN",funnel:"TOFU",sv:170,prev:'4',cur:1},
  {kw:"sd wan for small business",cat:"SD-WAN",funnel:"BOFU",sv:170,prev:'1',cur:1},
  {kw:"managed soc as a service",cat:"SecOps",funnel:"BOFU",sv:170,prev:'1',cur:1},
  {kw:"cloud firewall solutions",cat:"Cloud Security",funnel:"MOFU",sv:170,prev:'1',cur:1},
  {kw:"access control list example",cat:"NAC",funnel:"TOFU",sv:140,prev:'5',cur:1},
  {kw:"hardware firewall vs software firewall",cat:"NGFW",funnel:"TOFU",sv:140,prev:'1',cur:1},
  {kw:"proxy server firewall",cat:"NGFW",funnel:"TOFU",sv:140,prev:'1',cur:1},
  {kw:"benefits of firewall",cat:"NGFW",funnel:"TOFU",sv:140,prev:'1',cur:1},
  {kw:"ot infrastructure",cat:"OT Security",funnel:"MOFU",sv:140,prev:'1',cur:1},
  {kw:"sd wan software",cat:"SD-WAN",funnel:"TOFU",sv:140,prev:'-',cur:1},
  {kw:"what is managed sd wan",cat:"SD-WAN",funnel:"TOFU",sv:140,prev:'1',cur:1},
  {kw:"access control examples",cat:"NAC",funnel:"TOFU",sv:110,prev:'-',cur:1},
  {kw:"nac technology",cat:"NAC",funnel:"TOFU",sv:110,prev:'1',cur:1},
  {kw:"utm vs firewall",cat:"NGFW",funnel:"TOFU",sv:110,prev:'1',cur:1},
  {kw:"what is wan aggregation",cat:"SD-WAN",funnel:"TOFU",sv:110,prev:'1',cur:1},
  {kw:"sd wan security features",cat:"SD-WAN",funnel:"TOFU",sv:110,prev:'5',cur:1},
  {kw:"secops tools",cat:"SecOps",funnel:"MOFU",sv:110,prev:'-',cur:1},
  {kw:"secops tools",cat:"SecOps",funnel:"MOFU",sv:110,prev:'-',cur:1},
  {kw:"ai based security system",cat:"AI Cybersecurity",funnel:"MOFU",sv:90,prev:'1',cur:1},
  {kw:"ai security services",cat:"AI Cybersecurity",funnel:"BOFU",sv:90,prev:'32',cur:1},
  {kw:"networking acl",cat:"NAC",funnel:"TOFU",sv:90,prev:'27',cur:1},
  {kw:"access control in network security",cat:"NAC",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"how firewalls work",cat:"NGFW",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"firewall vs waf",cat:"NGFW",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"what is ot in cybersecurity",cat:"OT Security",funnel:"MOFU",sv:90,prev:'20',cur:1},
  {kw:"best sd wan",cat:"SD-WAN",funnel:"BOFU",sv:90,prev:'-',cur:1},
  {kw:"mpls to sd wan",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"wan security issues",cat:"SD-WAN",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"cloud firewall management",cat:"Cloud Security",funnel:"TOFU",sv:90,prev:'1',cur:1},
  {kw:"aiops network",cat:"AI Cybersecurity",funnel:"MOFU",sv:70,prev:'22',cur:1},
  {kw:"iot firewall",cat:"NAC",funnel:"BOFU",sv:70,prev:'1',cur:1},
  {kw:"software firewall vs hardware firewall",cat:"NGFW",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"distributed firewall",cat:"NGFW",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"network firewall security price",cat:"NGFW",funnel:"BOFU",sv:70,prev:'24',cur:1},
  {kw:"what is proxy firewall",cat:"NGFW",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"what are software firewalls",cat:"NGFW",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"next generation firewall vs waf",cat:"NGFW",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"network firewall cost",cat:"NGFW",funnel:"BOFU",sv:70,prev:'19',cur:1},
  {kw:"iot/ot security",cat:"OT Security",funnel:"TOFU",sv:70,prev:'24',cur:1},
  {kw:"securing ot networks",cat:"OT Security",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"sd wan overview",cat:"SD-WAN",funnel:"TOFU",sv:70,prev:'86',cur:1},
  {kw:"advantages of sd wan",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'1',cur:1},
  {kw:"diy vs managed sd wan",cat:"SD-WAN",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"wan security measures",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'1',cur:1},
  {kw:"sd wan cost savings",cat:"SD-WAN",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"wan security risks",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'1',cur:1},
  {kw:"sd wan lte",cat:"SD-WAN",funnel:"TOFU",sv:70,prev:'19',cur:1},
  {kw:"sd wan application performance",cat:"SD-WAN",funnel:"MOFU",sv:70,prev:'1',cur:1},
  {kw:"secops definition",cat:"SecOps",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"cloud application security solutions",cat:"Cloud Security",funnel:"MOFU",sv:70,prev:'-',cur:1},
  {kw:"what is a cloud firewall",cat:"Cloud Security",funnel:"TOFU",sv:70,prev:'1',cur:1},
  {kw:"enterprise cloud security solutions",cat:"Cloud Security",funnel:"MOFU",sv:70,prev:'1',cur:1},
  {kw:"what is iam security",cat:"NAC",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"business firewall solutions",cat:"NGFW",funnel:"BOFU",sv:50,prev:'1',cur:1},
  {kw:"firewall vs utm",cat:"NGFW",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"border firewall",cat:"NGFW",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"enterprise security firewall",cat:"NGFW",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"next generation firewall benefits",cat:"NGFW",funnel:"MOFU",sv:50,prev:'1',cur:1},
  {kw:"manufacturing ot security",cat:"OT Security",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"operational technology networks",cat:"OT Security",funnel:"MOFU",sv:50,prev:'21',cur:1},
  {kw:"How Does Sase Work",cat:"SASE",funnel:"TOFU",sv:50,prev:'19',cur:1},
  {kw:"definition sd wan",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'-',cur:1},
  {kw:"sd wan security concerns",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"sd wan for enterprise",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'27',cur:1},
  {kw:"what does sd wan mean",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'24',cur:1},
  {kw:"diy sd wan",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"why is sd wan important",cat:"SD-WAN",funnel:"TOFU",sv:50,prev:'1',cur:1},
  {kw:"SOAR integration",cat:"SecOps",funnel:"MOFU",sv:50,prev:'-',cur:1},
  {kw:"cloud computing encryption",cat:"Cloud Security",funnel:"TOFU",sv:50,prev:'6',cur:1},
  {kw:"best cloud security tools",cat:"Cloud Security",funnel:"BOFU",sv:50,prev:'5',cur:1},
  {kw:"ai security challenges",cat:"AI Cybersecurity",funnel:"MOFU",sv:40,prev:'1',cur:1},
  {kw:"network access control products",cat:"NAC",funnel:"BOFU",sv:40,prev:'1',cur:1},
  {kw:"how network firewall works",cat:"NGFW",funnel:"TOFU",sv:40,prev:'69',cur:1},
  {kw:"next gen firewall magic quadrant",cat:"NGFW",funnel:"MOFU",sv:40,prev:'1',cur:1},
  {kw:"enterprise firewall router",cat:"NGFW",funnel:"BOFU",sv:40,prev:'27',cur:1},
  {kw:"iot and ot security",cat:"OT Security",funnel:"TOFU",sv:40,prev:'28',cur:1},
  {kw:"what does ot stand for in cyber security",cat:"OT Security",funnel:"MOFU",sv:40,prev:'1',cur:1},
  {kw:"operational technology network",cat:"OT Security",funnel:"MOFU",sv:40,prev:'18',cur:1},
  {kw:"sdwan explained",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'21',cur:1},
  {kw:"sd wan pricing model",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'4',cur:1},
  {kw:"sd wan bandwidth",cat:"SD-WAN",funnel:"MOFU",sv:40,prev:'1',cur:1},
  {kw:"wan sd wan",cat:"SD-WAN",funnel:"TOFU",sv:40,prev:'1',cur:1},
  {kw:"secops team",cat:"SecOps",funnel:"TOFU",sv:40,prev:'1',cur:1},
  {kw:"SOC in cybersecurity",cat:"SecOps",funnel:"TOFU",sv:40,prev:'-',cur:1},
  {kw:"security operations team",cat:"SecOps",funnel:"TOFU",sv:40,prev:'1',cur:1},
  {kw:"firewall cloud security",cat:"Cloud Security",funnel:"TOFU",sv:40,prev:'1',cur:1},
  {kw:"public cloud security issues",cat:"Cloud Security",funnel:"TOFU",sv:40,prev:'1',cur:1},
  {kw:"security on iot devices",cat:"NAC",funnel:"TOFU",sv:30,prev:'24',cur:1},
  {kw:"cyber security iot devices",cat:"NAC",funnel:"TOFU",sv:30,prev:'20',cur:1},
  {kw:"application proxy firewall",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"firewall security price",cat:"NGFW",funnel:"BOFU",sv:30,prev:'28',cur:1},
  {kw:"ngfw network",cat:"NGFW",funnel:"TOFU",sv:30,prev:'5',cur:1},
  {kw:"ngfw throughput",cat:"NGFW",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"next generation enterprise firewall",cat:"NGFW",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"firewall utm ngfw",cat:"NGFW",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"ot it security",cat:"OT Security",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"Sase Service Provider",cat:"SASE",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"whats sd wan",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'91',cur:1},
  {kw:"sd wan connectivity",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'22',cur:1},
  {kw:"sd wan what is it",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'22',cur:1},
  {kw:"sd wan price comparison",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"difference between wan and sd wan",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'23',cur:1},
  {kw:"sd wan concept",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'26',cur:1},
  {kw:"sd wan as a service pricing",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"sd wan solutions with dynamic routing",cat:"SD-WAN",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"sd wan aggregation",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"sd wan vs firewall",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'1',cur:1},
  {kw:"small business wan",cat:"SD-WAN",funnel:"BOFU",sv:30,prev:'1',cur:1},
  {kw:"what is sd wan and how does it work",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'19',cur:1},
  {kw:"difference between sd wan and wan",cat:"SD-WAN",funnel:"TOFU",sv:30,prev:'25',cur:1},
  {kw:"How to migrate from VPN to ZTNA",cat:"Zero Trust",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"Automated threat detection and response",cat:"SecOps",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"secops software",cat:"SecOps",funnel:"MOFU",sv:30,prev:'1',cur:1},
  {kw:"CWPP solutions",cat:"Cloud Security",funnel:"MOFU",sv:30,prev:'2',cur:1},
  {kw:"best cloud firewall",cat:"Cloud Security",funnel:"BOFU",sv:30,prev:'1',cur:1},
  {kw:"ai security benefits",cat:"AI Cybersecurity",funnel:"MOFU",sv:20,prev:'1',cur:1},
  {kw:"what is ai in cybersecurity",cat:"AI Cybersecurity",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"ai security providers",cat:"AI Cybersecurity",funnel:"BOFU",sv:20,prev:'30',cur:1},
  {kw:"network access control methods",cat:"NAC",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"access control methods in computer networks",cat:"NAC",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"nac network access control products",cat:"NAC",funnel:"BOFU",sv:20,prev:'1',cur:1},
  {kw:"network firewall definition",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"transparent mode firewall",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"firewall transparent mode",cat:"NGFW",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"ngfw magic quadrant",cat:"NGFW",funnel:"MOFU",sv:20,prev:'6',cur:1},
  {kw:"firewall security price in usa",cat:"NGFW",funnel:"BOFU",sv:20,prev:'27',cur:1},
  {kw:"price of hardware firewall",cat:"NGFW",funnel:"BOFU",sv:20,prev:'26',cur:1},
  {kw:"wan sdn",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'25',cur:1},
  {kw:"sd wan cost calculator",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"sd wan fec",cat:"SD-WAN",funnel:"MOFU",sv:20,prev:'1',cur:1},
  {kw:"sdn sd wan",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"sdn wan solutions",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"sd wan and cloud",cat:"SD-WAN",funnel:"BOFU",sv:20,prev:'1',cur:1},
  {kw:"sd wan software defined wan",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'23',cur:1},
  {kw:"sd-wan aggregation",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"sd wan enterprise edition",cat:"SD-WAN",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"what is secaas",cat:"SecOps",funnel:"TOFU",sv:20,prev:'1',cur:1},
  {kw:"SECaaS examples",cat:"SecOps",funnel:"TOFU",sv:20,prev:'2',cur:1},
  {kw:"SECaaS providers",cat:"SecOps",funnel:"BOFU",sv:20,prev:'1',cur:1},
  {kw:"cloud network security tools",cat:"Cloud Security",funnel:"MOFU",sv:20,prev:'1',cur:1},
  {kw:"public cloud security challenges",cat:"Cloud Security",funnel:"TOFU",sv:20,prev:'4',cur:1},
  {kw:"cloud security tools list",cat:"Cloud Security",funnel:"MOFU",sv:20,prev:'-',cur:1},
  {kw:"physical firewall prices",cat:"NGFW",funnel:"BOFU",sv:10,prev:'82',cur:1},
  {kw:"Quantum-Safe Security",cat:"Quantum Security",funnel:"TOFU",sv:10,prev:'1',cur:1},
  {kw:"sd wan security measures",cat:"SD-WAN",funnel:"MOFU",sv:10,prev:'1',cur:1},
  {kw:"best cloud-native firewall for cloud security",cat:"Cloud Security",funnel:"BOFU",sv:10,prev:'1',cur:1},
  {kw:"how ai security works",cat:"AI Cybersecurity",funnel:"TOFU",sv:0,prev:'1',cur:1},
  {kw:"ai cybersecurity applications",cat:"AI Cybersecurity",funnel:"MOFU",sv:0,prev:'1',cur:1},
  {kw:"SECaaS use cases",cat:"SecOps",funnel:"TOFU",sv:0,prev:'3',cur:1},
  {kw:"SecOps automation steps",cat:"SecOps",funnel:"MOFU",sv:0,prev:'49',cur:1},
  {kw:"reduce MTTR in SecOps",cat:"SecOps",funnel:"TOFU",sv:0,prev:'-',cur:1},
  {kw:"public cloud security threats",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'7',cur:1},
  {kw:"cloud network security risks",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'9',cur:1},
  {kw:"cloud workload protection platform defined",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'5',cur:1},
  {kw:"cwpp benefits",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'-',cur:1},
  {kw:"public cloud security measures",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'1',cur:1},
  {kw:"cloud security tool types",cat:"Cloud Security",funnel:"TOFU",sv:0,prev:'1',cur:1},
];

const POS_CATS = ['All','NGFW','SD-WAN','NAC','Zero Trust','Top Opportunities','AI Cybersecurity','OT Security','Quantum Security','SASE','Cloud Security','SecOps'];
const WOW_ROWS = Object.entries(CAT_KEYWORDS)
  .filter(([c])=>POS_CATS.includes(c))
  .flatMap(([c,l])=>l.map(k=>({keyword:k.keyword,category:c,vol:k.vol_jan26,prev:(k.ranks[48]??101) as number,cur:(k.ranks[49]??101) as number,ranks:k.ranks})));
const POS_GAIN = WOW_ROWS.filter(r=>r.cur<r.prev&&r.prev<=100).sort((a,b)=>(b.prev-b.cur)-(a.prev-a.cur)||b.vol-a.vol);
const POS_LOSS = WOW_ROWS.filter(r=>r.cur>r.prev&&r.cur<=100).sort((a,b)=>(b.cur-b.prev)-(a.cur-a.prev)||b.vol-a.vol);

const RISK_ROWS = Object.entries(CAT_KEYWORDS).flatMap(([c,l])=>l.map(k=>({keyword:k.keyword,category:c,vol:k.vol_jan26,funnel:(k.funnel||'TOFU') as 'TOFU'|'MOFU'|'BOFU',base:k.ranks[0] as number|null,prev:k.ranks[48] as number|null,cur:k.ranks[49] as number|null})))
  .filter((r,i,a)=>a.findIndex(x=>x.keyword===r.keyword)===i);
const RISK = (()=>{
  const lostSinceDec = RISK_ROWS.filter(r=>r.base!=null&&r.cur!=null&&r.cur>r.base);
  const droppedSinceDec = RISK_ROWS.filter(r=>r.base!=null&&r.cur==null).sort((a,b)=>b.vol-a.vol);
  const atRisk = RISK_ROWS.filter(r=>r.cur==null||r.cur>10).sort((a,b)=>b.vol-a.vol);
  const highRisk = RISK_ROWS.filter(r=>r.cur!=null&&r.cur>10&&r.cur<=40).sort((a,b)=>b.vol-a.vol);
  const perCat = Object.keys(CAT_STATS).map(c=>({
    cat:c,
    declining:CAT_STATS[c].declining,
    notRanking:CAT_STATS[c].not_ranking,
    total:CAT_STATS[c].total,
  })).sort((a,b)=>(b.declining+b.notRanking)-(a.declining+a.notRanking));
  const sumCats = (k:'declining'|'not_ranking')=>Object.values(CAT_STATS).reduce((a,s)=>a+s[k],0);
  return {
    decliners:sumCats('declining'),
    notRanking:sumCats('not_ranking'),
    lostSinceDecCount:lostSinceDec.length,
    droppedCount:droppedSinceDec.length,
    droppedTop:droppedSinceDec.slice(0,12),
    topVol:atRisk[0],
    mostAffected:perCat[0],
    priority:(['TOFU','MOFU','BOFU'] as const).flatMap(f=>highRisk.filter(r=>r.funnel===f).slice(0,5)),
    highRiskCount:highRisk.length,
  };
})();


const CMP_CATS = ['NGFW','SD-WAN','NAC','Zero Trust','Top Opportunities','AI Cybersecurity','OT Security','Quantum Security','SASE','Cloud Security','SecOps'];
// Weekly trend per category · 50 weeks (Dec 31 → Dec 09) · null = not tracked yet / AIO flag not in source before Sep 23
// Source: 11 Category With AIO Data.csv
const TREND: Record<"avg"|"page1"|"aio"|"nr",Record<string,(number|null)[]>> = {
  avg: {
    "NGFW": [3.42,3.2,3.06,3.09,3.3,3.34,3.57,2.5,2.52,2.35,2.52,2.64,2.59,2.73,2.7,2.33,2.06,2.41,2.08,2.26,2.26,3.04,2.63,2.15,2.52,2.65,2.25,2.35,2.34,2.45,3.72,2.96,2.64,2.44,2.89,3.06,3.71,3.15,2.71,3.33,3.48,3.88,3.33,5.26,3.87,4.17,4.22,2.45,11.33,8.71],
    "SD-WAN": [6.21,8.11,6.32,6.16,7.45,7.96,6.45,5.95,5.59,6,7.36,7.22,3.96,2.91,5.03,4.8,4.98,5.02,5.02,5.74,4.04,5.11,4.5,4.04,4.32,3.66,3,3.55,3.68,5.52,5.72,4.19,4.66,4.47,4.59,3.11,3.72,4.75,4.04,5.55,7.21,6.66,7.47,9.58,7.73,5.67,4.59,4.56,12.76,9.05],
    "NAC": [3.37,5.46,3.97,4.62,5.76,5.98,3.36,3.57,4.57,3.71,4.73,6.53,3.27,3.41,2.84,4.03,4.26,2.87,3.08,3.03,2.53,2.72,2.41,3.05,2.87,2.43,4.07,3.43,3.66,3.68,3.68,3.82,3.72,3.56,3.36,3.49,4.49,3.48,4.79,2.52,5.08,2.35,3.47,3.83,5.32,3.08,4.72,3.03,9.83,7.15],
    "Zero Trust": [6.8,3.75,3.5,3,3.6,3.37,5.95,2.85,2.75,4.8,3.2,3.4,3.3,3.75,2.65,1.95,3.32,2.45,4.15,2.1,2.95,4.05,3.85,2.75,5.4,3,1.35,2.35,2.8,2.05,1.8,1.95,2,4.1,1.85,3,2.75,1.7,1.8,5.45,6.3,3.25,2.05,3,3.55,3.7,3.65,3.2,12.7,24.05],
    "Top Opportunities": [7.49,8.19,7.02,8.11,7.81,7.76,6.11,6.36,5.23,4.76,4.98,6.6,4.72,5,4.79,4.96,5.54,7.06,5.68,5.69,5.13,5.98,5.76,6.31,4.65,7.5,9.22,8.64,9.25,9.47,8.4,8.18,7.39,7.82,8.73,8.09,9.95,9.17,9.35,9.6,6.88,7.33,6.91,7.14,8.38,8.05,8.26,5.59,14.17,9.06],
    "AI Cybersecurity": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,6.8,2.9,7.78,8.56,7.22,10.43,11.21,9.85,8.93,8.74,8.65,9.7,8.35,7.48,8.4,9.25,11.11,15.99,11.51,14.98,9.46,18.14,14.35],
    "OT Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,1,7.86,8.63,7.36,5.82,6.18,7.24,6.6,8.07,6.7,7.98,7.43,8.02,7.09,7.91,8.27,5.39,4.25,7.36,5.91,14.27,12.97],
    "Quantum Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,10.48,7.33,4.95,7.32,7.67,5.76,4.25,5.95,6.33,7.14,5.68,4.91,5.64,7.59,7,6.15,9.52,9.9,8.05,13.33,11.96,22.73,13.92],
    "SASE": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,2.72,1.86,3.29,3.68,2.97,1.9,2.18,2.23,2.03,2.46,2.66,1.97,1.82,3,2.61,1.9,2.83,3.6,1.93,1.72,2.17,3.1,7.73],
    "Cloud Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,6.76,12.55],
    "SecOps": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,7.93,12.87]
  },
  page1: {
    "NGFW": [133,132,134,133,131,134,134,135,136,136,135,137,135,135,135,134,137,135,137,135,134,133,132,133,131,131,133,134,135,134,131,133,134,134,130,128,126,129,131,130,126,127,132,114,124,122,125,134,88,78],
    "SD-WAN": [110,105,109,107,104,101,108,109,109,109,105,104,109,112,105,107,109,110,107,107,100,100,102,101,99,105,104,104,99,98,101,102,103,103,102,99,99,99,106,97,94,98,97,84,92,94,106,108,72,78],
    "NAC": [72,74,72,71,70,70,72,73,71,73,72,70,75,74,73,68,67,75,71,73,73,72,71,70,71,72,70,71,69,70,72,70,70,71,71,71,69,71,67,73,62,72,70,67,63,67,66,72,44,49],
    "Zero Trust": [16,17,18,20,18,19,16,19,19,17,17,18,19,18,19,19,17,20,18,20,20,19,18,19,16,18,20,19,19,20,19,19,20,18,19,18,19,19,20,17,18,19,20,19,18,18,18,18,12,7],
    "Top Opportunities": [37,36,39,36,35,35,39,37,40,38,41,40,41,41,42,38,37,34,35,39,37,34,35,32,35,35,30,31,31,35,35,31,35,32,31,30,27,30,32,26,29,31,32,31,27,30,33,38,21,25],
    "AI Cybersecurity": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,7,9,7,6,6,58,54,60,52,59,60,57,62,59,61,62,54,50,49,48,62,32,27],
    "OT Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,3,32,30,35,36,37,39,38,38,40,39,37,34,36,34,33,38,39,36,39,23,21],
    "Quantum Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,14,16,17,14,16,17,17,16,16,16,18,16,18,13,17,16,16,14,14,14,16,8,6],
    "SASE": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,26,27,27,27,27,28,28,29,28,27,27,29,27,29,27,28,26,28,27,29,28,27,20],
    "Cloud Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,84,67],
    "SecOps": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,28,33]
  },
  aio: {
    "NGFW": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,106,83,69,86,100,86,97,96,100,107,83,58],
    "SD-WAN": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,75,46,46,52,48,46,55,72,81,87,61,66],
    "NAC": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,43,47,46,58,52,56,47,55,54,61,40,33],
    "Zero Trust": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,18,11,13,14,17,14,15,16,15,15,12,6],
    "Top Opportunities": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,20,16,23,24,29,27,20,24,25,28,17,12],
    "AI Cybersecurity": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,38,37,37,45,44,43,37,33,33,52,31,14],
    "OT Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,29,21,25,25,25,24,30,27,24,30,21,13],
    "Quantum Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,15,15,12,17,15,14,14,14,12,13,7,3],
    "SASE": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,24,23,19,21,23,22,21,20,24,24,22,15],
    "Cloud Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,58,42],
    "SecOps": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,23,22]
  },
  nr: {
    "NGFW": [0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2,2,1,2,3,2,3,1,1,2,1,2,2,2,2,2,2,2,1,0,4,1,0,4,3,3,0,2,6,24],
    "SD-WAN": [3,0,0,0,0,2,3,1,2,1,1,1,10,11,6,4,3,4,6,4,14,12,13,17,14,14,16,18,20,14,14,17,18,13,13,22,22,19,17,17,20,13,12,10,14,15,10,8,14,25],
    "NAC": [5,0,2,2,1,0,5,3,1,1,0,1,2,2,3,3,3,2,3,1,4,6,6,5,5,5,5,6,7,5,5,6,4,5,5,6,6,5,5,5,14,6,5,5,6,7,5,4,10,18],
    "Zero Trust": [0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    "Top Opportunities": [2,1,1,2,2,3,2,2,2,4,1,1,2,1,1,2,1,1,2,1,3,5,3,7,6,1,4,5,5,4,2,5,3,4,4,5,7,3,3,6,9,6,6,6,7,5,3,3,7,14],
    "AI Cybersecurity": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,126,126,127,127,127,50,49,47,51,51,48,47,47,59,53,48,48,46,50,46,47,50,87],
    "OT Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,43,3,3,2,1,2,1,1,1,0,0,2,4,3,3,1,0,2,1,1,1,6],
    "Quantum Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,7,7,8,9,7,7,8,7,7,6,6,6,6,11,6,8,7,8,8,7,4,6,16],
    "SASE": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,1,2,2,2,1,1,2,0,1,2,1,0,2,0,2,1,1,0,2,1,1,1,0],
    "Cloud Security": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,48,26],
    "SecOps": [null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,70,53]
  }
};
const AIO_CMP: Record<string,{p:number|null;c:number}> = {
  "NGFW":{p:83,c:58},
  "SD-WAN":{p:61,c:66},
  "NAC":{p:40,c:33},
  "Zero Trust":{p:12,c:6},
  "Top Opportunities":{p:17,c:12},
  "AI Cybersecurity":{p:31,c:14},
  "OT Security":{p:21,c:13},
  "Quantum Security":{p:7,c:3},
  "SASE":{p:22,c:15},
  "Cloud Security":{p:58,c:42},
  "SecOps":{p:23,c:22}
};

const CMP_COL = {avg:'#7C3AED',page1:'#0A7A55',aio:'#4338CA',nr:'#D93025'} as const;
function CatWeekCompare(){
  const [sel,setSel] = useState<string>('NGFW');
  const cur = CAT_STATS[sel], prv = PREV_STATS[sel], ai = AIO_CMP[sel];
  const isNewCat = prv.total>0 && prv.valid===0 && prv.not_ranking===0 && prv.avg_rank===0;
  const rows = [
    {label:'Avg. Position',p:isNewCat?null:prv.avg_rank,c:cur.avg_rank,color:CMP_COL.avg,goodUp:false,dec:true},
    {label:'Page 1',p:isNewCat?null:prv.valid,c:cur.valid,color:CMP_COL.page1,goodUp:true,dec:false},
    {label:'AIO Keywords',p:ai.p,c:ai.c,color:CMP_COL.aio,goodUp:true,dec:false},
    {label:'Not Ranking (NR)',p:isNewCat?null:prv.not_ranking,c:cur.not_ranking,color:CMP_COL.nr,goodUp:false,dec:false},
  ];
  const mono = {fontFamily:"'DM Mono',monospace"};
  return (
    <div>
      <div style={{fontSize:11,color:'var(--text3)',marginBottom:8}}>Select a category to compare previous week (Wk49) vs current week (Wk50)</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:16}}>
        {CMP_CATS.map(c=>(
          <button key={c} onClick={()=>setSel(c)} style={{fontSize:11,fontWeight:700,padding:'5px 12px',borderRadius:16,cursor:'pointer',border:'1px solid '+(sel===c?'#1A56DB':'var(--border)'),background:sel===c?'#1A56DB':'transparent',color:sel===c?'#fff':'var(--text2)'}}>{c}</button>
        ))}
      </div>
      <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',marginBottom:14,flexWrap:'wrap',gap:8}}>
        <span style={{fontSize:20,fontWeight:900,color:'var(--text)'}}>{sel}</span>
        <span style={{fontSize:10,color:'var(--text3)',...mono}}>PREV Dec 02 (wk49) → CURR Dec 09 (wk50)</span>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',marginBottom:16,background:'rgba(26,86,219,.06)',border:'1px solid rgba(26,86,219,.18)',borderRadius:10}}>
        <span style={{fontSize:11,fontWeight:800,color:'#1A56DB'}}>Total Keywords</span>
        <div style={{height:22,flex:1,maxWidth:'60%',background:'#1A56DB',borderRadius:5}}/>
        <span style={{fontSize:18,fontWeight:800,color:'var(--text)',...mono}}>{cur.total}</span>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:22}}>
        {rows.map(r=>{
          const hasPrev = r.p!=null;
          const d = hasPrev ? Math.round((r.c-(r.p as number))*10)/10 : 0;
          const good = d===0?null:(r.goodUp?d>0:d<0);
          const col=good===null?'#64748B':good?'#0A7A55':'#D93025';
          const max = Math.max(r.c,(r.p as number)||0,1);
          return (
            <div key={r.label}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
                <span style={{fontSize:13,fontWeight:800,color:r.color}}>{r.label}</span>
                {hasPrev && <span style={{fontSize:11,fontWeight:800,padding:'2px 10px',borderRadius:12,background:col+'1F',color:col,...mono}}>{d===0?'No change':`${d>0?'▲ +':'▼ '}${d}`}</span>}
              </div>
              <div style={{display:'grid',gridTemplateColumns:'44px 1fr',alignItems:'center',rowGap:8,columnGap:8}}>
                <span style={{fontSize:10,color:'var(--text3)',...mono}}>PREV</span>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  {hasPrev ? <div style={{height:22,width:`${Math.max((r.p as number)/max*80,1.5)}%`,background:'#CBD5E1',borderRadius:4,transition:'width .4s'}}/> : null}
                  <span style={{fontSize:14,color:'#64748B',fontWeight:700,...mono}}>{hasPrev?r.p:'-'}{hasPrev&&r.label==='Page 1'&&<span style={{marginLeft:6,fontSize:12}}>{((r.p as number)/prv.total*100).toFixed(0)}%</span>}</span>
                </div>
                <span style={{fontSize:10,color:'var(--text)',fontWeight:800,...mono}}>CURR</span>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <div style={{height:28,width:`${Math.max(r.c/max*80,1.5)}%`,background:r.color,borderRadius:4,transition:'width .4s'}}/>
                  <span style={{fontSize:17,color:'var(--text)',fontWeight:800,...mono}}>{r.c}{r.label==='Page 1'&&<span style={{marginLeft:6,fontSize:13}}>{(r.c/cur.total*100).toFixed(0)}%</span>}</span>
                </div>
              </div>
              {r.dec && <div style={{fontSize:9,color:'var(--text3)',marginTop:6}}>Lower = better</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TREND_METRICS = [
  {key:'avg' as const,label:'Avg. Position',axis:'Avg Position (lower = better)',reverse:true},
  {key:'page1' as const,label:'Page 1',axis:'# at Page 1 (Rank 1–10)',reverse:false},
  {key:'aio' as const,label:'AIO Keywords',axis:'# AIO keywords (data from Sep 23)',reverse:false},
  {key:'nr' as const,label:'NR (Not Ranking)',axis:'# Not ranking',reverse:false},
];
function CatTrend(){
  const [metric,setMetric] = useState<'avg'|'page1'|'aio'|'nr'>('avg');
  const [off,setOff] = useState<string[]>([]);
  const ref = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart|null>(null);
  const m = TREND_METRICS.find(x=>x.key===metric)!;
  const start = metric==='aio' ? 38 : 0;  // AIO flags exist in the source file from Sep 23 (week 39) onward
  useEffect(()=>{
    if(!ref.current) return;
    chartRef.current?.destroy();
    chartRef.current = new Chart(ref.current,{
      type:'line',
      data:{labels:WEEKS.slice(start),datasets:CMP_CATS.filter(c=>!off.includes(c)).map(c=>({
        label:c,data:TREND[metric][c].slice(start),borderColor:catColor(c),backgroundColor:'transparent',borderWidth:2.2,pointRadius:2,pointHoverRadius:5,tension:.3,spanGaps:false
      }))},
      options:{
        responsive:true,maintainAspectRatio:false,animation:{duration:250},
        interaction:{mode:'nearest',intersect:false},
        plugins:{legend:{display:false}},
        scales:{
          x:{grid:{color:'#F1F5F9'},ticks:{font:{size:9},maxRotation:40,color:'#64748B'}},
          y:{reverse:m.reverse,beginAtZero:!m.reverse,min:m.reverse?1:undefined,grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B'},title:{display:true,text:m.axis,font:{size:10},color:'#64748B'}}
        }
      }
    });
    return ()=>{chartRef.current?.destroy();chartRef.current=null;};
  },[metric,off]);
  const toggle = (c:string)=>setOff(o=>o.includes(c)?o.filter(x=>x!==c):[...o,c]);
  return (
    <div className="fn-card fn-full" style={{marginBottom:16}}>
      <div className="fn-card-head" style={{flexWrap:'wrap',gap:8}}>
        <div className="fn-card-icon" style={{background:'rgba(26,86,219,.1)'}}>📈</div>
        <span className="fn-card-title">Category Trendline — 50 Weeks</span>
        <span className="fn-card-meta">{metric==='aio'?'Sep 23 → Dec 09, 2026':'Dec 2025 → Dec 2026'} · click a metric or a category to toggle</span>
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
        {TREND_METRICS.map(t=>{const on=metric===t.key;return (
          <button key={t.key} type="button" onClick={()=>setMetric(t.key)} aria-pressed={on} style={{fontSize:11,fontWeight:800,padding:'6px 14px',borderRadius:8,cursor:'pointer',border:'1.5px solid '+(on?CMP_COL[t.key]:'var(--border)'),background:on?CMP_COL[t.key]:'transparent',color:on?'#fff':'var(--text2)'}}>{t.label}</button>
        );})}
      </div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10,alignItems:'center'}}>
        {CMP_CATS.map(c=>{const on=!off.includes(c);return (
          <button key={c} type="button" onClick={()=>toggle(c)} aria-pressed={on} style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:10,fontWeight:700,padding:'4px 10px',borderRadius:16,cursor:'pointer',border:'1.5px solid '+(on?catColor(c):'var(--border)'),background:on?'#fff':'transparent',color:on?'var(--text)':'var(--text3)',opacity:on?1:.55,textDecoration:on?'none':'line-through'}}>
            <span style={{width:8,height:8,borderRadius:'50%',background:catColor(c),display:'inline-block'}}/>{c}
          </button>
        );})}
        <button type="button" onClick={()=>setOff([])} style={{fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:16,cursor:'pointer',border:'1px solid var(--border)',background:'transparent',color:'var(--text2)'}}>Show all</button>
        <button type="button" onClick={()=>setOff([...CMP_CATS])} style={{fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:16,cursor:'pointer',border:'1px solid var(--border)',background:'transparent',color:'var(--text2)'}}>Hide all</button>
      </div>
      <div className="fn-chart-wrap" style={{height:340}}><canvas ref={ref}></canvas></div>
      <div style={{fontSize:10,color:'var(--text3)',marginTop:8}}>Cloud Security and SecOps are tracked from Dec 02.{metric==='aio'?' AIO flags are available in the source file from Sep 23 onward.':''}</div>
    </div>
  );
}

function KwHead({cls,cols}:{cls:string;cols:string[]}){
  return <div className={`fn-kwhead ${cls}`}>{cols.map(c=><span key={c}>{c}</span>)}</div>;
}

function Spark({ranks}:{ranks:(number|null)[]}){
  const W=70,H=20,NR=101,n=ranks.length;
  const first=ranks.findIndex(r=>r!=null);
  if(first<0) return <span style={{width:W,flexShrink:0}}/>;
  const pts=ranks.map((r,i)=>({i,v:r==null?NR:r})).slice(first);
  const vs=pts.map(p=>p.v); const mn=Math.min(...vs), mx=Math.max(...vs);
  const xy=pts.map(p=>[(p.i/(n-1))*(W-4)+2, mx===mn?H/2:((p.v-mn)/(mx-mn))*(H-4)+2]);
  const last=xy[xy.length-1];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{flexShrink:0}} aria-label={`${n}-week rank trend`}>
      <title>{n}-week rank trend (higher line = better rank)</title>
      <polyline points={xy.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')} fill="none" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={last[0]} cy={last[1]} r="2.2" fill="#1E293B"/>
    </svg>
  );
}

const SORT_OPTIONS = [
  {v:'vol',l:'Search volume (high → low)'},
  {v:'rankBest',l:'Current rank (best → worst)'},
  {v:'rankWorst',l:'Current rank (worst → best)'},
  {v:'wowUp',l:'WoW change (most improved)'},
  {v:'wowDown',l:'WoW change (most declined)'},
  {v:'az',l:'Keyword (A → Z)'},
];
function sortKws(kws: KW[], mode: string): KW[] {
  const a=[...kws];
  const cur=(k:KW)=>k.current_rank;
  const wow=(k:KW)=>{const p=k.ranks[k.ranks.length-2],c=k.ranks[k.ranks.length-1];return (p==null||c==null)?null:c-p;};
  const vol=(x:KW,y:KW)=>y.vol_jan26-x.vol_jan26;
  if(mode==='rankBest') a.sort((x,y)=>(cur(x)??999)-(cur(y)??999)||vol(x,y));
  else if(mode==='rankWorst') a.sort((x,y)=>(cur(x)==null?-1:0)-(cur(y)==null?-1:0)||(cur(y)??999)-(cur(x)??999)||vol(x,y));
  else if(mode==='wowUp') a.sort((x,y)=>(wow(x)??999)-(wow(y)??999)||vol(x,y));
  else if(mode==='wowDown') a.sort((x,y)=>(wow(y)??-999)-(wow(x)??-999)||vol(x,y));
  else if(mode==='az') a.sort((x,y)=>x.keyword.localeCompare(y.keyword));
  else a.sort(vol);
  return a;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [selectedCat, setSelectedCat] = useState<string>('NGFW');
  const [posFilter, setPosFilter] = useState<Record<string,string>>({gain:'All',loss:'All',solid:'All',vol:'All'});
  const [selectedFunnel, setSelectedFunnel] = useState<'All'|'TOFU'|'MOFU'|'BOFU'>('All');
  const [selectedRankFilter, setSelectedRankFilter] = useState<'All'|'Rank1'|'Page1'|'Page2_10'|'NotRanking'|'Funnel'>('All');
  const [selectedBlFunnel, setSelectedBlFunnel] = useState<'TOFU'|'MOFU'|'BOFU'>('TOFU');
  const [catSort, setCatSort] = useState<string>('vol');
  const [posInited, setPosInited] = useState(false);
  const [trafficInited, setTrafficInited] = useState(false);
  const [modal1100, setModal1100] = useState(false);
  const [modalNR, setModalNR] = useState(false);
  const [modalAIO, setModalAIO] = useState(false);

  const chartsRef = useRef<Record<string, Chart>>({});

  function makeChart(id: string, cfg: object) {
    if(chartsRef.current[id]) { chartsRef.current[id].destroy(); }
    const ctx = document.getElementById(id) as HTMLCanvasElement | null;
    if(!ctx) return;
    Chart.defaults.color = '#64748B';
    (Chart.defaults as any).borderColor = '#E2E8F0';
    chartsRef.current[id] = new Chart(ctx, cfg as any);
  }

  // Overview charts
  useEffect(() => {
    setTimeout(() => {
      // WoW Sentiment Distribution — Dec 02→Dec 09 · from 9_Category_With_AIO.csv
      makeChart('wowDistChart', {
        type:'bar',
        data:{
          labels:['↑20+','↑10-20','↑5-10','↑1-5','Stable','↓1-5','↓5-10','↓10-20','↓20+'],
          datasets:[{
            label:'Keywords',
            data:WOW_DIST,
            backgroundColor:['#0A7A55','#059669','#10B981','#6EE7B7','#CBD5E1','#FCA5A5','#F87171','#EF4444','#DC2626'],
            borderRadius:5,borderSkipped:false
          }]
        },
        options:{
          responsive:true,maintainAspectRatio:false,
          plugins:{legend:{display:false}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:9},maxRotation:30,color:'#64748B'}},
            y:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B'}}
          }
        }
      });

      // Net WoW per category — Dec 02 → Dec 09 (week-over-week)
      const wowCats = ['NGFW','SD-WAN','NAC','Zero Trust','Top Opportunities','AI Cybersecurity','OT Security','Quantum Security','SASE','Cloud Security','SecOps'];
      const wowLabels = ['NGFW','SD-WAN','NAC','Zero Trust','Top Opps','AI Cyber','OT Sec','Quantum','SASE','Cloud Sec','SecOps'];
      makeChart('netWowChart', {
        type:'bar',
        data:{
          labels:wowLabels,
          datasets:[
            {label:'↑ Gaining (WoW)',data:wowCats.map(c=>WOW_STATS[c]?.improving||0),backgroundColor:'rgba(10,122,85,.65)',borderRadius:5,borderSkipped:false},
            {label:'→ Stable',data:wowCats.map(c=>WOW_STATS[c]?.stable||0),backgroundColor:'rgba(203,213,225,.7)',borderRadius:5,borderSkipped:false},
            {label:'↓ Losing (WoW)',data:wowCats.map(c=>WOW_STATS[c]?.declining||0),backgroundColor:'rgba(217,48,37,.55)',borderRadius:5,borderSkipped:false}
          ]
        },
        options:{
          responsive:true,maintainAspectRatio:false,
          plugins:{
            legend:{position:'top',labels:{font:{size:11,weight:'600'},boxWidth:12,color:'#334155',padding:12}},
            tooltip:{callbacks:{title:(items:any)=>`${items[0].label} · Dec 02 → Dec 09`}}
          },
          scales:{
            x:{stacked:true,grid:{display:false},ticks:{font:{size:10},color:'#64748B'}},
            y:{stacked:true,grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B'}}
          }
        }
      });


      // Cat bar — 9 categories Dec 09
      makeChart('catBarChart', {
        type:'bar',
        data:{
          labels:['NGFW','SD-WAN','NAC','ZeroTrust','TopOpps','AI Cyber','OT Sec','Quantum','SASE','CloudSec','SecOps'],
          datasets:[
            {label:'Page 1',data:['NGFW','SD-WAN','NAC','Zero Trust','Top Opportunities','AI Cybersecurity','OT Security','Quantum Security','SASE','Cloud Security','SecOps'].map(c=>CAT_STATS[c].valid),backgroundColor:'rgba(10,122,85,.75)',borderRadius:5,borderSkipped:false},
            {label:'Total',data:[141,130,80,20,49,136,46,28,30,157,115],backgroundColor:'rgba(10,122,85,.18)',borderRadius:5,borderSkipped:false}
          ]
        },
        options:{
          responsive:true,maintainAspectRatio:false,
          plugins:{legend:{position:'top',labels:{font:{size:11,weight:'600'},boxWidth:12,color:'#334155',padding:12}}},
          scales:{
            x:{grid:{display:false},ticks:{font:{size:9},color:'#64748B'}},
            y:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B'}}
          }
        }
      });
    }, 100);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderPositionCharts = useCallback(() => {
    // Vol-weighted Page 1 (rank 1-10) capture rate per category — computed from full CSV Aug 12
    const catLabels = ['NGFW','SASE','SD-WAN','NAC','Zero Trust','OT Sec','Top Opps','Quantum','AI Cyber'];
    const catColors = [
      'rgba(10,122,85,.70)',
      'rgba(6,182,212,.70)',
      'rgba(180,83,9,.70)',
      'rgba(26,86,219,.70)',
      'rgba(124,58,237,.70)',
      'rgba(99,102,241,.70)',
      'rgba(217,48,37,.70)',
      'rgba(236,72,153,.70)',
      'rgba(245,158,11,.70)',
    ];
    // Pre-computed: page1Vol / totalVol × 100 per category (all keywords, Dec 09)
    const velScores = [77.7,69.1,38,69,54.3,82.5,42.6,1.3,33.6]; // Dec 09

    const velCtx = document.getElementById('velocityChart') as HTMLCanvasElement | null;
    if (!velCtx) return;
    if (chartsRef.current['velocityChart']) chartsRef.current['velocityChart'].destroy();
    chartsRef.current['velocityChart'] = new Chart(velCtx, {
      type: 'bar',
      data: {
        labels: catLabels,
        datasets: [{
          label: '% Vol at Page 1',
          data: velScores,
          backgroundColor: catColors,
          borderRadius: 7,
          borderSkipped: false,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx: any) => ` ${ctx.parsed.x}% of tracked vol at Page 1 (rank 1–10)`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: '#F1F5F9' },
            ticks: { color: '#64748B', font: { size: 11 }, callback: (v: any) => `${v}%` },
            max: 100,
          },
          y: {
            grid: { display: false },
            ticks: { color: '#334155', font: { size: 12, weight: '600' } },
          },
        },
      },
    } as any);

    // Force a resize so the chart fills its container correctly
    setTimeout(() => {
      chartsRef.current['velocityChart']?.resize();
    }, 50);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openFromHome(tab: string, cat?: string) {
    if(cat) setSelectedCat(cat);
    handleTabSwitch(tab);
  }

  function handleTabSwitch(id: string) {
    setActiveTab(id);
    window.scrollTo({top:0,behavior:'smooth'});
    if(id === 'position' && !posInited) {
      setPosInited(true);
      setTimeout(() => { renderPositionCharts(); window.dispatchEvent(new Event('resize')); }, 100);
    }
    if(id === 'traffic' && !trafficInited) {
      setTrafficInited(true);
      setTimeout(() => { renderTrafficCharts(); window.dispatchEvent(new Event('resize')); }, 100);
    }
    // Trigger chart resize after tab becomes visible
    setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
  }

  const renderTrafficCharts = useCallback(() => {
    // GSC — Organic search traffic trend (area + lines)
    makeChart('trafficOrgChart', {
      type:'line',
      data:{
        labels: TRAFFIC_WEEKS,
        datasets:[
          {label:'All Organic',data:TRAFFIC_DATA.allOrganic,borderColor:'#1A56DB',backgroundColor:'rgba(26,86,219,.07)',borderWidth:2.5,pointRadius:2.5,pointHoverRadius:6,tension:.38,fill:true},
          {label:'Branded',data:TRAFFIC_DATA.branded,borderColor:'#7C3AED',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[5,3]},
          {label:'Non-Branded',data:TRAFFIC_DATA.nonBranded,borderColor:'#0A7A55',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38},
        ]
      },
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'top',labels:{font:{size:10,weight:'600'},boxWidth:10,color:'#334155',padding:10}},tooltip:{callbacks:{label:(ctx:any)=>`${ctx.dataset.label}: ${Number(ctx.raw)?.toLocaleString()}`}}},scales:{x:{grid:{color:'#F1F5F9'},ticks:{font:{size:9},autoSkip:false,minRotation:45,maxRotation:45,color:'#64748B'}},y:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B',callback:(v:any)=>v>=1000?`${(v/1000).toFixed(0)}K`:v},title:{display:true,text:'Weekly Sessions (GSC)',font:{size:10},color:'#64748B'}}}}
    });

    // GA — Page-level traffic 33-week line
    makeChart('trafficPageChart', {
      type:'line',
      data:{
        labels: TRAFFIC_WEEKS,
        datasets:[
          {label:'/cyberglossary',data:TRAFFIC_DATA.cyberglossary,borderColor:'#D93025',backgroundColor:'transparent',borderWidth:2.5,pointRadius:2,pointHoverRadius:6,tension:.38},
          {label:'/products',data:TRAFFIC_DATA.products,borderColor:'#B45309',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38},
          {label:'/home page',data:TRAFFIC_DATA.homePage,borderColor:'#0E7490',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38},
          {label:'/blog',data:TRAFFIC_DATA.blog,borderColor:'#059669',backgroundColor:'transparent',borderWidth:1.5,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[4,2]},
          {label:'/solutions',data:TRAFFIC_DATA.solutions,borderColor:'#7C3AED',backgroundColor:'transparent',borderWidth:1.5,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[4,2]},
          {label:'/about-us',data:TRAFFIC_DATA.aboutUs,borderColor:'#EC4899',backgroundColor:'transparent',borderWidth:1.5,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[4,2]},
        ]
      },
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'top',labels:{font:{size:10,weight:'600'},boxWidth:10,color:'#334155',padding:8}},tooltip:{callbacks:{label:(ctx:any)=>`${ctx.dataset.label}: ${Number(ctx.raw)?.toLocaleString()}`}}},scales:{x:{grid:{color:'#F1F5F9'},ticks:{font:{size:9},maxRotation:30,autoSkip:false,color:'#64748B',callback:(val:any,idx:number)=>(idx===41||(idx%4===0&&idx<39))?val:''}},y:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B',callback:(v:any)=>v>=1000?`${(v/1000).toFixed(0)}K`:v},title:{display:true,text:'Weekly Sessions (GA)',font:{size:10},color:'#64748B'}}}}
    });

    // GA — Direct traffic comparison: Direct vs Direct (Valid)
    makeChart('trafficDirectChart', {
      type:'line',
      data:{
        labels: TRAFFIC_WEEKS,
        datasets:[
          {label:'Direct (All)',data:TRAFFIC_DATA.directGA,borderColor:'#7C3AED',backgroundColor:'rgba(124,58,237,.07)',borderWidth:2.5,pointRadius:2.5,pointHoverRadius:6,tension:.38,fill:true},
          {label:'Direct (Valid — excl. email/live-chat/Nexus)',data:TRAFFIC_DATA.directValid,borderColor:'#F59E0B',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[5,3]},
          {label:'Direct (Valid — excl. Downloads)',data:TRAFFIC_DATA.directDownloads,borderColor:'#0E7490',backgroundColor:'transparent',borderWidth:2,pointRadius:2,pointHoverRadius:5,tension:.38,borderDash:[3,4]},
        ]
      },
      options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'top',labels:{font:{size:10,weight:'600'},boxWidth:10,color:'#334155',padding:10}},tooltip:{callbacks:{label:(ctx:any)=>`${ctx.dataset.label}: ${Number(ctx.raw)?.toLocaleString()}`}}},scales:{x:{grid:{color:'#F1F5F9'},ticks:{font:{size:9},autoSkip:false,minRotation:45,maxRotation:45,color:'#64748B'}},y:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B',callback:(v:any)=>v>=1000?`${(v/1000).toFixed(0)}K`:v},title:{display:true,text:'Weekly Sessions (GA)',font:{size:10},color:'#64748B'}}}}
    });

    // GA — Horizontal bar: page sessions Dec 02 vs Dec 09
    makeChart('trafficPageBarChart', {
      type:'bar',
      data:{
        labels:['/cyberglossary','/products','/home page','/blog','/solutions','/about-us','/articles'],
        datasets:[
          {label:'Dec 02',data:[TRAFFIC_DATA.cyberglossary[48],TRAFFIC_DATA.products[48],TRAFFIC_DATA.homePage[48],TRAFFIC_DATA.blog[48],TRAFFIC_DATA.solutions[48],TRAFFIC_DATA.aboutUs[48],TRAFFIC_DATA.articles[48]],backgroundColor:'rgba(100,116,139,.4)',borderRadius:3,borderSkipped:false},
          {label:'Dec 09',data:[TRAFFIC_DATA.cyberglossary[49],TRAFFIC_DATA.products[49],TRAFFIC_DATA.homePage[49],TRAFFIC_DATA.blog[49],TRAFFIC_DATA.solutions[49],TRAFFIC_DATA.aboutUs[49],TRAFFIC_DATA.articles[49]],backgroundColor:['rgba(217,48,37,.75)','rgba(180,83,9,.75)','rgba(14,116,144,.75)','rgba(5,150,105,.75)','rgba(124,58,237,.75)','rgba(236,72,153,.75)','rgba(100,116,139,.75)'],borderRadius:3,borderSkipped:false},
        ]
      },
      options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'top',labels:{font:{size:10,weight:'600'},boxWidth:10,color:'#334155',padding:8}},tooltip:{callbacks:{label:(ctx:any)=>`${ctx.dataset.label}: ${Number(ctx.raw)?.toLocaleString()}`}}},scales:{x:{grid:{color:'#F1F5F9'},ticks:{font:{size:10},color:'#64748B',callback:(v:any)=>v>=1000?`${(v/1000).toFixed(0)}K`:v}},y:{grid:{display:false},ticks:{font:{size:10,weight:'600'},color:'#334155'}}}}
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Solid R1 list — keywords at #1 for most of 34 weeks

  const volWeightedCats = [
    {name:'NGFW',score:32.7,color:'var(--green)'},
    {name:'SD-WAN',score:44.8,color:'var(--amber)'},
    {name:'NAC',score:26.2,color:'var(--blue)'},
    {name:'Zero Trust',score:9.6,color:'var(--purple)'},
    {name:'Top Opps',score:15.6,color:'var(--red)'}
  ];

  const scorecardStatuses: Record<string,{label:string;color:string}> = {
    'NGFW':{label:'⚠ Softening',color:'var(--amber)'},
    'SD-WAN':{label:'⚠ Softening',color:'var(--amber)'},
    'NAC':{label:'⚠ Declining',color:'var(--red)'},
    'Zero Trust':{label:'⚠ Declining',color:'var(--red)'},
    'Top Opportunities':{label:'⚠ Declining',color:'var(--red)'},
    'AI Cybersecurity':{label:'🆕 New',color:'#F59E0B'},
    'OT Security':{label:'✅ Stable',color:'var(--green)'},
    'Quantum Security':{label:'🆕 New',color:'#EC4899'},
    'SASE':{label:'🆕 New · 50% P1',color:'#06B6D4'},
    'Cloud Security':{label:'🆕 New',color:'#0EA5E9'},
    'SecOps':{label:'🆕 New',color:'#14B8A6'}
  };

  function buildCatTableHtml(kws: KW[]): string {
    kws = sortKws(kws, catSort);
    function sparklineSvg(ranks: (number|null)[]): string {
      const W = 120, H = 28, NR = 101;
      const mapped = ranks.map(r => (r === null || r === undefined) ? NR : r);
      const anyRanked = mapped.some(r => r < NR);
      if (!anyRanked) return `<svg width="${W}" height="${H}"></svg>`;
      const maxR = Math.max(...mapped);
      const pts: string[] = [];
      mapped.forEach((r, i) => {
        const x = (i / (mapped.length - 1)) * (W - 4) + 2;
        const y = maxR === 1 ? 2 : ((r - 1) / (maxR - 1)) * (H - 4) + 2;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      });
      return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.join(' ')}" fill="none" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[pts.length-1].split(',')[0]}" cy="${pts[pts.length-1].split(',')[1]}" r="2.5" fill="#1E293B"/></svg>`;
    }
    function cellStyle(r: number | null): string {
      if (r === null || r === undefined) return 'text-align:center;color:#94A3B8;font-size:11px;font-family:\'DM Mono\',monospace;font-weight:600';
      const bg = rankColor(r);
      const col = rankTextColor(r);
      return `text-align:center;background:${bg};color:${col};font-weight:700;font-size:12px;font-family:'DM Mono',monospace`;
    }
    return `<table style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr style="border-bottom:2px solid #E2E8F0">
        <th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;min-width:180px">Keyword</th>
        <th style="text-align:right;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Vol<br/><span style="font-weight:500;font-size:9px">Search</span></th>
        <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Baseline<br/><span style="font-weight:500;font-size:9px">Dec 31</span></th>
        <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Dec 02<br/><span style="font-weight:500;font-size:9px">Prev Week</span></th>
        <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#1A56DB;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Dec 09<br/><span style="font-weight:500;font-size:9px">Latest</span></th>
        <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Δ WoW<br/><span style="font-weight:500;font-size:9px">WoW Dec 02 → Dec 09</span></th>
        <th style="text-align:center;padding:8px 16px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">50-Week Trend<br/><span style="font-weight:500;font-size:9px">Dec → Dec 09</span></th>
      </tr></thead>
      <tbody>
      ${kws.map((d,i) => {
        const dec31 = d.ranks[0];
        const nw = d.category==='Cloud Security'||d.category==='SecOps';  // new categories: no prior-week data
        const aug12 = d.ranks[48] ?? null;  // Dec 02 (prev week)
        const aug19 = d.ranks[49] ?? d.current_rank;  // Dec 09 (latest)
        const chg = (aug19 !== null && aug12 !== null) ? (aug19 - aug12) : null;
        const chgColor = chg === null ? '#64748B' : chg < 0 ? '#0A7A55' : chg > 0 ? '#D93025' : '#64748B';
        const chgLabel = chg === null ? '—' : chg < 0 ? `↑${Math.abs(chg)}` : chg > 0 ? `↓${chg}` : '—';
        const vol = d.vol_jan26 >= 1000 ? `${(d.vol_jan26/1000).toFixed(d.vol_jan26>=10000?0:1)}K` : d.vol_jan26 > 0 ? String(d.vol_jan26) : '—';
        return `<tr style="border-bottom:1px solid #F1F5F9;background:${i%2===0?'#ffffff':'#FAFBFC'}">
          <td style="padding:7px 12px;font-weight:700;color:#0F172A;white-space:nowrap">${d.keyword}</td>
          <td style="padding:7px 12px;text-align:right;font-size:11px;font-family:'DM Mono',monospace;font-weight:600;color:#64748B;white-space:nowrap">${vol}</td>
          <td style="${cellStyle(dec31)};padding:7px 12px">${dec31??(nw?'-':101)}</td>
          <td style="${cellStyle(aug12)};padding:7px 12px">${aug12??101}</td>
          <td style="${cellStyle(aug19)};padding:7px 12px;border:1.5px solid rgba(26,86,219,.25)">${aug19??101}</td>
          <td style="text-align:center;padding:7px 12px;font-weight:700;font-size:12px;font-family:'DM Mono',monospace;color:${chgColor}">${chgLabel}</td>
          <td style="padding:5px 16px;text-align:center">${sparklineSvg(d.ranks)}</td>
        </tr>`;
      }).join('')}
      </tbody>
    </table>`;
  }

  const B = (t:string|number)=><strong>{t}</strong>;
  const tf = (k:keyof typeof TRAFFIC_DATA)=>{const v=TRAFFIC_DATA[k][49];return v>=100000?Math.round(v/1000)+'K':v>=1000?(v/1000).toFixed(1)+'K':String(v);};
  const sg = (n:number)=>`${n>=0?'+':'−'}${Math.abs(n).toLocaleString()}`;
  const ab = (n:number)=>`${Math.abs(n).toFixed(2)}%`;
  const sp = (n:number)=>`${n>=0?'+':'−'}${Math.abs(n).toFixed(2)}%`;

    const overviewInsights: InsightItem[] = [
    {tone:'red',title:'Page 1 and Rank #1 both fell',body:<>{B('411 of 932')} tracked keywords rank on Page 1 (44.1%), down {B(28)} from 439 last week, and Rank #1 fell to {B(283)} ({B('−97')} WoW). Across all 932 keywords, {B(372)} declined against {B(206)} that improved; {B('NGFW')} ({B(25)}), {B('Cloud Security')} ({B(21)}) and {B('AI Cybersecurity')} ({B(16)}) lost the most #1 positions.</>},
    {tone:'red',title:'Not Ranking climbed',body:<>{B(270)} of 932 keywords are not ranking, up from 213 last week ({B('+57')}). {B(128)} dropped out of the SERP this week, led by {B('iam')} (33.1K SV, was {B('#23')}), {B('iot')} (27.1K SV, was {B('#25')}) and {B('phishing definition')} (27.1K SV, was {B('#24')}). {B('AI Cybersecurity')} holds {B(87)} of the 270 and {B('NGFW')} rose from 6 to {B(24)}.</>},
    {tone:'blue',title:'Room to recover',body:<>{B(RANK_11_100.length)} keywords sit on Pages 2–10 (ranks 11–100), down from 280 last week as more keywords fell out of the top 100 entirely (Not Ranking rose to 270). They remain the nearest-term opportunity to push onto Page 1.</>},
  ];
  const tvR1 = TOP_VOL.filter(d=>d.current_rank===1).length;
  const tvNR = TOP_VOL.filter(d=>d.current_rank===null).length;
    const kwperfInsights: InsightItem[] = [
    {tone:'green',title:'Rank #1 wins on high volume',body:<>{B(tvR1)} of the {B(TOP_VOL.length)} highest-volume keywords hold position #1 this week.</>,icon:'ok'},
    {tone:'red',title:'Funnel mix of #1 rankings',body:<>Of {B(283)} keywords at #1, {B(253)} are TOFU/MOFU and {B(30)} are BOFU, versus 355 and 25 last week.</>},
    {tone:'red',title:'High-volume gaps',body:<>{B(tvNR)} top-volume keywords are not ranking: {B('quantum computing')} (74K SV) and {B('what is phishing')} (74K, out since Wk49 from #8). {B('ips')} (49.5K) recovered to {B('#10')}, {B('phishing')} (49.5K) jumped {B('#33 → #1')} and {B('cybersecurity')} (201K) rose {B('#39 → #4')}, while {B('cloud security tips')} (823K) slipped {B('#1 → #13')}, {B('zero day')} (368K) fell {B('#6 → #23')} and {B('vpn')} (673K) fell {B('#12 → #20')}.</>,icon:'warn'},
  ];
  const topGain = POS_GAIN[0], topLoss = POS_LOSS[0];
  const posInsights: InsightItem[] = [
    {tone:POS_GAIN.length>=POS_LOSS.length?'green':'amber',title:POS_GAIN.length>=POS_LOSS.length?'Gainers lead the week':'Decliners outnumber gainers',body:<>{B(POS_GAIN.length)} keywords improved vs {B(POS_LOSS.length)} that declined WoW. Biggest jump: {B(topGain.keyword)} (#{topGain.prev} → #{topGain.cur}).</>},
    {tone:'red',title:'Biggest drop to recover',body:<>{B(topLoss.keyword)} fell #{topLoss.prev} → #{topLoss.cur}. Only keywords ranked in both weeks are listed, so NR moves are excluded.</>},
    {tone:'blue',title:'Stable core, volatile edge',body:<>{B(solidR1.length)} keywords have held #1 for 24+ weeks, while the top {B(volatileKws.length)} zig-zag keywords reverse direction up to {B(volatileKws[0].reversals)} times across 50 weeks.</>},
  ];
  const cs = CAT_STATS[selectedCat], ws = WOW_STATS[selectedCat], wm = WOW_MOVERS[selectedCat];
  const catInsights: InsightItem[] = cs && ws ? [
    {tone:cs.pct as number>=75?'green':'amber',title:`${selectedCat}: Page 1 coverage`,body:<>{B(`${cs.valid} of ${cs.total}`)} keywords are on Page 1 ({B(`${cs.pct}%`)}), with {B(cs.rank1)} at #1 and an average position of {B(cs.avg_rank)}.</>,icon:'ok'},
    {tone:ws.net>=0?'green':'red',title:ws.net>=0?'Net gain week over week':'Net loss week over week',body:<>{B(ws.improving)} keywords improved and {B(ws.declining)} declined, a net of {B(`${ws.net>=0?'+':'−'}${Math.abs(ws.net)}`)}. {wm?.gainers[0]&&<>Top gain: {B(wm.gainers[0].kw)} (#{wm.gainers[0].from} → #{wm.gainers[0].to}). </>}{wm?.decliners[0]&&<>Top drop: {B(wm.decliners[0].kw)} (#{wm.decliners[0].from} → #{wm.decliners[0].to}).</>}</>,icon:ws.net>=0?'up':'down'},
    {tone:cs.not_ranking>10?'red':'blue',title:cs.not_ranking>0?'Growth opportunity':'Full visibility',body:cs.not_ranking>0?<>{B(cs.not_ranking)} keywords are not ranking ({B(`${Math.round(cs.not_ranking/cs.total*100)}%`)} of the set). Content for these terms is the largest upside.</>:<>Every tracked keyword in this category ranks in the top 100. Focus on lifting Page 1 keywords to #1.</>,icon:'info'},
  ] : [
    {tone:'blue',title:'Backlink view',body:<>Compare keywords with and without backlinks to see where link-building lifts rankings.</>},
    {tone:'green',title:'Page 1 leaders',body:<>{B(411)} of 932 keywords rank on Page 1 and {B(283)} sit at #1 across all 11 categories.</>},
    {tone:'amber',title:'Watch list',body:<>{B(270)} keywords are not ranking. Select a category tab to see its share.</>},
  ];
    const riskInsights: InsightItem[] = [
    {tone:'red',title:'Biggest single risk',body:<>{B('what is phishing')} (74K SV) is still not ranking after dropping out of the SERP from #8, along with {B('quantum computing')} (74K SV). Newly dropped this week: {B('iam')} (33.1K SV, was #23), {B('iot')} (27.1K SV, was #25) and {B('phishing definition')} (27.1K SV, was #24). In total, {B(RISK.notRanking)} of 932 keywords are not ranking and {B(RISK.decliners)} declined week over week ({RISK.mostAffected.cat} is most affected).</>},
    {tone:'amber',title:'AI Cybersecurity exposure',body:<>{B(`${CAT_STATS['AI Cybersecurity'].not_ranking} of ${CAT_STATS['AI Cybersecurity'].total}`)} AI Cybersecurity keywords are not ranking, {B(CAT_STATS['AI Cybersecurity'].declining)} declined WoW (23 lost positions, 38 dropped off), and only {B(`${CAT_STATS['AI Cybersecurity'].pct}%`)} are on Page 1, the weakest coverage of all 11 categories, with just {B(CAT_STATS['AI Cybersecurity'].improving)} keywords improving.</>},
    {tone:'red',title:'Rank #1 losses across most categories',body:<>{B('AI Cybersecurity')} fell from {B('30 → 14')} #1s, {B('NGFW')} lost {B(25)} (83 to 58), {B('Cloud Security')} lost {B(21)} (63 to 42) and {B('NAC')} lost {B(8)} (40 to 32). {B('SD-WAN')} was the only category to gain #1 positions ({B('+5')}, 61 to 66).</>},
  ];
    const trafficInsights: InsightItem[] = [
    {tone:'amber',title:'Organic traffic declined',body:<>All Organic Traffic is {B(tf('allOrganic'))}, down {B(ab(TRAFFIC_WOW.allOrganic.pct))} ({B(sg(TRAFFIC_WOW.allOrganic.abs))}) WoW (Dec 02 → Dec 09). Branded is {B(tf('branded'))} and Non-Branded {B(tf('nonBranded'))}.</>,icon:'info'},
    {tone:'red',title:'Branded and non-branded both fell',body:<>Branded fell {B(ab(TRAFFIC_WOW.branded.pct))} ({B(sg(TRAFFIC_WOW.branded.abs))}), led by {B('/support/product-downloads')} ({B('−23,234')}), while Non-Branded fell {B(ab(TRAFFIC_WOW.nonBranded.pct))} ({B(sg(TRAFFIC_WOW.nonBranded.abs))}), led by {B('proxy-server')} ({B('−2,652')}), a steeper percentage drop on the non-branded side.</>,icon:'down'},
    {tone:'blue',title:'Page traffic fell, /solutions grew',body:<>/cyberglossary fell {B(ab(TRAFFIC_WOW.cyberglossary.pct))} ({B(sg(TRAFFIC_WOW.cyberglossary.abs))}), /blog {B(sp(TRAFFIC_WOW.blog.pct))}, /home page {B(sp(TRAFFIC_WOW.homePage.pct))}, /about-us {B(sp(TRAFFIC_WOW.aboutUs.pct))}, /products {B(sp(TRAFFIC_WOW.products.pct))} and /articles {B(sp(TRAFFIC_WOW.articles.pct))}, while /solutions rose {B(sp(TRAFFIC_WOW.solutions.pct))} ({B(sg(TRAFFIC_WOW.solutions.abs))}).</>,icon:'info'},
    {tone:'blue',title:'Direct down, referrals up',body:<>Direct (All) fell {B(ab(TRAFFIC_WOW.directGA.pct))} to {B(tf('directGA'))} and Direct (Valid) fell {B(ab(TRAFFIC_WOW.directValid.pct))} to {B(tf('directValid'))}. Referrals rose {B(sp(TRAFFIC_WOW.referrals.pct))} to {B(tf('referrals'))}.</>},
  ];

  return (
    <div style={{fontFamily:"'DM Sans',sans-serif",background:'#F5F7FA',color:'#0F172A',fontSize:13,lineHeight:1.5,minHeight:'100vh',overflowX:'hidden'}}>
      <div className="fn-page">

        {/* HEADER */}
        <div className="fn-header">
          <div className="fn-logo-box">
            <ImageWithFallback src={fortinetLogo} alt="Fortinet logo" className="fn-logo-img" />
          </div>
          <div className="fn-header-body">
            <div className="fn-header-eyebrow">SEO INTELLIGENCE</div>
            <div className="fn-header-title">Fortinet Week Over Week Metrics</div>
          </div>
        </div>

        {/* TABS */}
        <div className="fn-tabs-bar">
          <button className={`fn-tab-btn fn-tab-home${activeTab==='home'?' active':''}`} onClick={()=>handleTabSwitch('home')} title="Home" aria-label="Home">⌂ Home</button>
          {[
            {id:'traffic',label:'📈 Traffic Overview'},
            {id:'overview',label:'⬡ Position Overview'},
            {id:'kwperf',label:'🔑 Keyword Performance'},
            {id:'position',label:'📍 Keyword Position Insight'},
            {id:'categories',label:'◫ By Category'},
            {id:'risk',label:'⚠ Top Risk'}
          ].map(t=>(
            <button
              key={t.id}
              className={`fn-tab-btn${activeTab===t.id?' active':''}`}
              onClick={()=>handleTabSwitch(t.id)}
            >{t.label}</button>
          ))}
        </div>

        {/* ═══ HOME ═══ */}
        <div className={`fn-tab-panel${activeTab==='home'?' active':''}`}>
          <HomePage onOpen={openFromHome} />
        </div>

        {/* ═══ OVERVIEW ═══ */}
        <div className={`fn-tab-panel${activeTab==='overview'?' active':''}`}>
          <TabHead eyebrow="02 — POSITION OVERVIEW" title="Position Overview" sub="Rank #1, Page 1 and not-ranking totals across 932 keywords" accent="#1A56DB" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={overviewInsights} />
          <div className="fn-kpi-strip">
            <div className="fn-kpi fn-kpi-green">
              <div className="fn-kpi-label">Rank #1 Keywords</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val green">283</div>
                <span style={{fontSize:13,fontWeight:700,color:'#D93025',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>▼ 25.5% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 380</div>
              <div className="fn-kpi-sub">30.4% of all tracked</div>
            </div>
            <div className="fn-kpi fn-kpi-blue">
              <div className="fn-kpi-label">Page 1</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val blue">411</div>
                <span style={{fontSize:13,fontWeight:700,color:'#D93025',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>▼ 6.4% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 439</div>
              <div className="fn-kpi-sub">44.1% of all tracked keywords</div>
            </div>
            <div className="fn-kpi fn-kpi-cyan">
              <div className="fn-kpi-label">Rank 11–100</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val cyan">{RANK_11_100.length}</div>
                <span style={{fontSize:13,fontWeight:700,color:RANK_11_100.length>280?'#D93025':'#059669',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>{RANK_11_100.length>280?'▲':'▼'} {(Math.abs(RANK_11_100.length-280)/280*100).toFixed(1)}% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 280</div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:4}}>
                <div className="fn-kpi-sub" style={{margin:0}}>{(RANK_11_100.length/932*100).toFixed(1)}% of all tracked</div>
                <button onClick={()=>setModal1100(true)} style={{fontSize:10,fontWeight:700,color:'#fff',background:'#F97316',border:'none',borderRadius:20,padding:'2px 10px',cursor:'pointer',fontFamily:"'DM Mono',monospace",letterSpacing:'.03em',whiteSpace:'nowrap'}}>VIEW LIST</button>
              </div>
            </div>
            <div className="fn-kpi fn-kpi-amber">
              <div className="fn-kpi-label">Not Ranking</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val amber">{NOT_RANKING.length}</div>
                <span style={{fontSize:13,fontWeight:700,color:NOT_RANKING.length>213?'#D93025':'#059669',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>{NOT_RANKING.length>213?'▲':'▼'} {(Math.abs(NOT_RANKING.length-213)/213*100).toFixed(1)}% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 213</div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:4}}>
                <div className="fn-kpi-sub" style={{margin:0}}>{(NOT_RANKING.length/932*100).toFixed(1)}% of all tracked</div>
                <button onClick={()=>setModalNR(true)} style={{fontSize:10,fontWeight:700,color:'#fff',background:'#F97316',border:'none',borderRadius:20,padding:'2px 10px',cursor:'pointer',fontFamily:"'DM Mono',monospace",letterSpacing:'.03em',whiteSpace:'nowrap'}}>VIEW LIST</button>
              </div>
            </div>
            <div className="fn-kpi" style={{background:'rgba(99,102,241,.07)',border:'1.5px solid rgba(99,102,241,.25)'}}>
              <div className="fn-kpi-label" style={{color:'#4338CA'}}>AIO Keywords</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val" style={{color:'#4338CA'}}>{AIO_KEYWORDS.length}</div>
                <span style={{fontSize:13,fontWeight:700,color:AIO_KEYWORDS.length>=375?'#059669':'#D93025',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>{AIO_KEYWORDS.length>=375?'▲':'▼'} {(Math.abs(AIO_KEYWORDS.length-375)/375*100).toFixed(1)}% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 375</div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:4}}>
                <div className="fn-kpi-sub" style={{margin:0}}>{(AIO_KEYWORDS.length/932*100).toFixed(1)}% of all tracked</div>
                <button onClick={()=>setModalAIO(true)} style={{fontSize:10,fontWeight:700,color:'#fff',background:'#4338CA',border:'none',borderRadius:20,padding:'2px 10px',cursor:'pointer',fontFamily:"'DM Mono',monospace",letterSpacing:'.03em',whiteSpace:'nowrap'}}>VIEW LIST</button>
              </div>
            </div>
            <div className="fn-kpi fn-kpi-red">
              <div className="fn-kpi-label">Total Tracked</div>
              <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6}}>
                <div className="fn-kpi-val red">932</div>
                <span style={{fontSize:13,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',letterSpacing:'.01em'}}>▲ 41.2% WoW</span>
              </div>
              <div style={{fontSize:11,fontWeight:600,color:'#94A3B8',fontFamily:"'DM Mono',monospace",letterSpacing:'.02em',marginTop:2,marginBottom:2}}>Prev 932</div>
              <div className="fn-kpi-sub">11 product categories</div>
            </div>
          </div>

          {/* Funnel KPI Strip — TOFU / MOFU / BOFU */}
          {(()=>{
            const cols = [
              {
                intent:'TOFU',
                label:'Top of Funnel',
                desc:'Informational / Awareness',
                color:'#1A56DB', colorVar:'var(--blue)', bgVar:'rgba(26,86,219,.07)', border:'rgba(26,86,219,.2)',
                keywords:612, page1:288, rank1:199,
                kwPct:((612/932)*100).toFixed(1),
                p1Pct:((288/612)*100).toFixed(1),
              },
              {
                intent:'MOFU',
                label:'Middle of Funnel',
                desc:'Consideration / Evaluation',
                color:'#0E7490', colorVar:'var(--cyan)', bgVar:'rgba(14,116,144,.07)', border:'rgba(14,116,144,.2)',
                keywords:224, page1:78, rank1:54,
                kwPct:((224/932)*100).toFixed(1),
                p1Pct:((78/224)*100).toFixed(1),
              },
              {
                intent:'BOFU',
                label:'Bottom of Funnel',
                desc:'Commercial / Purchase Intent',
                color:'#7C3AED', colorVar:'var(--purple)', bgVar:'rgba(124,58,237,.07)', border:'rgba(124,58,237,.2)',
                keywords:96, page1:45, rank1:30,
                kwPct:((96/932)*100).toFixed(1),
                p1Pct:((45/96)*100).toFixed(1),
              },
            ];
            return (
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:18}}>
                {cols.map(c=>(
                  <div key={c.intent} style={{background:c.bgVar,border:`1.5px solid ${c.border}`,borderRadius:12,padding:'16px 18px',position:'relative',overflow:'hidden'}}>
                    {/* top accent */}
                    <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:c.color,borderRadius:'12px 12px 0 0'}}/>
                    {/* intent badge + label */}
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10,marginTop:2}}>
                      <span style={{fontSize:10,fontWeight:900,padding:'2px 8px',borderRadius:4,letterSpacing:'.08em',
                        background:c.color,color:'#fff',fontFamily:"'DM Mono',monospace"}}>{c.intent}</span>
                      <div>
                        <div style={{fontSize:10,fontWeight:700,color:'var(--text)',lineHeight:1}}>{c.label}</div>
                        <div style={{fontSize:8,color:'var(--text3)',marginTop:1}}>{c.desc}</div>
                      </div>
                    </div>
                    {/* 3-metric row */}
                    <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginBottom:12}}>
                      {[
                        {label:'Keywords',val:c.keywords,sub:null,color:'var(--text)'},
                        {label:'Rank #1',val:c.rank1,sub:`${((c.rank1/c.keywords)*100).toFixed(0)}% of intent`,color:'#059669'},
                        {label:'Page 1',val:c.page1,sub:`${((c.page1/c.keywords)*100).toFixed(0)}% of intent`,color:c.color},
                      ].map((m,i)=>(
                        <div key={i} style={{background:'rgba(255,255,255,.6)',borderRadius:8,padding:'8px 10px',textAlign:'center',border:'1px solid rgba(0,0,0,.05)'}}>
                          <div style={{fontSize:8,fontWeight:700,color:'var(--text3)',fontFamily:"'DM Mono',monospace",textTransform:'uppercase',letterSpacing:'.05em',marginBottom:4}}>{m.label}</div>
                          <div style={{fontSize:22,fontWeight:900,color:m.color,fontFamily:"'DM Mono',monospace",lineHeight:1}}>{m.val}</div>
                          <div style={{fontSize:8,color:'var(--text3)',marginTop:3}}>{m.sub}</div>
                        </div>
                      ))}
                    </div>
                    {/* Page 1 progress bar */}
                    <div style={{fontSize:8,color:'var(--text3)',fontFamily:"'DM Mono',monospace",marginBottom:3,textTransform:'uppercase',letterSpacing:'.04em'}}>Page 1 Coverage</div>
                    <div style={{height:5,background:'rgba(0,0,0,.07)',borderRadius:3,overflow:'hidden'}}>
                      <div style={{height:'100%',width:`${c.p1Pct}%`,background:c.color,borderRadius:3,transition:'width .4s'}}/>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',marginTop:3}}>
                      <span style={{fontSize:8,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>{c.page1} of {c.keywords} on Page 1</span>
                      <span style={{fontSize:9,fontWeight:800,color:c.color,fontFamily:"'DM Mono',monospace"}}>{c.p1Pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* ══ Category bar charts ══ */}
          <div className="fn-wowstrip">
            {(()=>{
              const g=Object.values(WOW_STATS).reduce((a,w)=>a+w.improving,0), d=Object.values(WOW_STATS).reduce((a,w)=>a+w.declining,0), st=Object.values(WOW_STATS).reduce((a,w)=>a+w.stable,0), n=g-d, tot=g+d+st;
              const pc=(x:number)=>tot?(x/tot*100).toFixed(1)+'%':'0%';
              return [
                {v:g,l:'GAINING',c:'#0A7A55',p:pc(g)},{v:d,l:'DECLINING',c:'#D93025',p:pc(d)},{v:st,l:'STABLE',c:'#475569',p:pc(st)},{v:(n>=0?'+':'')+n,l:'NET WoW',c:n>=0?'#0A7A55':'#D93025',p:''}
              ].map(m=>(<div key={m.l} className="fn-wowstrip-i" style={{borderColor:m.c}}><div className="fn-wowstrip-v" style={{color:m.c}}>{m.v}{m.p&&<span style={{fontSize:'.5em',fontWeight:700,marginLeft:6,opacity:.8}}>{m.p}</span>}</div><div className="fn-wowstrip-l">{m.l}</div></div>));
            })()}
          </div>
          <div className="fn-card fn-card-blue" style={{marginBottom:18}}>
            <div className="fn-card-head"><span className="fn-card-title">Category Comparison · Avg. Position · Page 1 · AIO Keywords · Not Ranking (NR)</span><span className="fn-card-meta">Wk49 · Dec 02 vs Wk50 · Dec 09</span></div>
            <CatWeekCompare />
          </div>

          {/* ══ Category Performance — Card Grid ══ */}
          {(()=>{
            const CAT_ORDER = ['NGFW','Zero Trust','SASE','SD-WAN','NAC','OT Security','AI Cybersecurity','Top Opportunities','Quantum Security','Cloud Security','SecOps'];
            const perfOf = (c:string):{level:string;color:string;rank:number;pct:number} => {
              const st = CAT_STATS[c]; if(!st) return {level:'LOW PERFORMANCE',color:'#DC2626',rank:3,pct:0};
              const pct = st.total>0?(st.valid/st.total*100):0;
              if (pct>=90 && st.avg_rank<=3.0) return {level:'VERY GOOD',color:'#059669',rank:0,pct};
              if (pct>=85 && st.avg_rank<=4.0) return {level:'GOOD',color:'#1A56DB',rank:1,pct};
              if (pct>=70)                      return {level:'NEEDS ATTENTION',color:'#D97706',rank:2,pct};
              return {level:'LOW PERFORMANCE',color:'#DC2626',rank:3,pct};
            };
            const SORTED_CATS = [...CAT_ORDER].sort((x,y)=>{const px=perfOf(x),py=perfOf(y); return px.rank-py.rank || py.pct-px.pct;});
            const FUNNEL_CFG: Record<string,{bg:string;text:string;border:string}> = {
              TOFU:{bg:'rgba(26,86,219,.08)',text:'#1A56DB',border:'rgba(26,86,219,.2)'},
              MOFU:{bg:'rgba(6,182,212,.08)',text:'#0E7490',border:'rgba(6,182,212,.2)'},
              BOFU:{bg:'rgba(124,58,237,.08)',text:'#7C3AED',border:'rgba(124,58,237,.2)'},
            };
            const totKw   = Object.values(CAT_STATS).reduce((a,s)=>a+s.total,0);
            const totR1   = Object.values(CAT_STATS).reduce((a,s)=>a+s.rank1,0);
            const totP1   = Object.values(CAT_STATS).reduce((a,s)=>a+s.valid,0);
            const totR11  = RANK_11_100.length;
            const totNR   = Object.values(CAT_STATS).reduce((a,s)=>a+s.not_ranking,0);
            const totAIO  = AIO_KEYWORDS.length;
            const totGain = Object.values(WOW_STATS).reduce((a,w)=>a+w.improving,0);
            const totDec  = Object.values(WOW_STATS).reduce((a,w)=>a+w.declining,0);
            const totSta  = Object.values(WOW_STATS).reduce((a,w)=>a+w.stable,0);
            const netWow  = totGain - totDec;
            return (
              <div>
                {/* Section header + aggregate totals */}
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16,padding:'0 2px'}}>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{width:32,height:32,borderRadius:8,background:'rgba(26,86,219,.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,flexShrink:0}}>◈</div>
                    <div>
                      <div style={{fontSize:15,fontWeight:800,color:'var(--text)',letterSpacing:'-.01em'}}>Category Performance — Unified Overview</div>
                      <div style={{fontSize:11,color:'var(--text3)',marginTop:1}}>Source: Semrush · File: 11 Category With AIO Data.csv · All metrics · Dec 09, 2026 · WoW vs Dec 02</div>
                    </div>
                  </div>
                </div>

                {/* 3-column card grid */}
                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14}}>
                  {SORTED_CATS.map(cat=>{
                    const s = CAT_STATS[cat];
                    const w = WOW_STATS[cat]||{improving:0,declining:0,stable:0,net:0,bothNr:0,tracked:0,total:s?.total||0};
                    const fm = WOW_MOVERS_FUNNEL[cat]||{TOFU:[],MOFU:[],BOFU:[]};
                    if(!s) return null;
                    const cc = catColor(cat);
                    const p1pct = s.total>0?(s.valid/s.total*100):0;
                    const totalTracked = (w.improving+w.declining+w.stable)||1;
                    const gainPct = w.improving/totalTracked*100;
                    const decPct  = w.declining/totalTracked*100;
                    const staPct  = w.stable/totalTracked*100;
                    const net = w.improving - w.declining;
                    // Performance Indicator — Page 1% + Avg Rank (both required)
                    const perfPct = s.total>0?(s.valid/s.total*100):0;
                    const {level: perfLevel, color: perfColor} = perfOf(cat);
                    const p1Aug26 = (WEEKLY_PAGE1[cat]??[]).slice(-1)[0]??s.valid;
                    const p1Aug19 = (WEEKLY_PAGE1[cat]??[]).slice(-2)[0]??s.valid;
                    const p1Dec31 = (WEEKLY_PAGE1[cat]??[])[0]??s.valid;
                    const p1Wow   = p1Aug26 - p1Aug19;
                    const p1Ytd   = p1Aug26 - p1Dec31;
                    return (
                      <div key={cat} style={{
                        background:'var(--surface)',
                        border:'1px solid var(--border)',
                        borderRadius:12,
                        overflow:'hidden',
                        display:'flex',
                        flexDirection:'column',
                      }}>
                        {/* Category color accent bar */}
                        <div style={{height:4,background:cc,flexShrink:0}}/>

                        {/* Header */}
                        <div style={{padding:'13px 15px 10px',borderBottom:'1px solid var(--border)'}}>
                          <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:10}}>
                            <div>
                              <div style={{fontSize:14,fontWeight:900,color:cc,letterSpacing:'-.015em',lineHeight:1.1}}>{cat}</div>
                              <div style={{fontSize:10,color:'var(--text3)',marginTop:3}}>
                                {(w.improving+w.declining+w.stable)||s.total} of {s.total} tracked
                              </div>
                            </div>
                            <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4}}>
                              <span style={{fontSize:8,padding:'2px 8px',borderRadius:4,fontWeight:800,letterSpacing:'.04em',
                                background:perfColor+'18',color:perfColor,fontFamily:"'DM Mono',monospace",
                                display:'inline-flex',alignItems:'center',gap:4,whiteSpace:'nowrap'}}>
                                <span style={{width:6,height:6,borderRadius:'50%',background:perfColor,display:'inline-block',flexShrink:0}}/>
                                {perfLevel}
                              </span>
                              {s.isNew&&<span style={{fontSize:8,padding:'2px 6px',borderRadius:4,fontWeight:800,
                                background:'rgba(245,158,11,.15)',color:'#92400E',fontFamily:"'DM Mono',monospace"}}>NEW</span>}
                            </div>
                          </div>
                          {/* Stacked bar: gain / stable / decline */}
                          <div style={{height:6,borderRadius:3,overflow:'hidden',display:'flex',gap:.5}}>
                            {gainPct>0&&<div style={{flex:gainPct,background:'#10B981',transition:'flex .4s'}}/>}
                            {staPct>0&&<div style={{flex:staPct,background:'rgba(100,116,139,.35)',transition:'flex .4s'}}/>}
                            {decPct>0&&<div style={{flex:decPct,background:'#EF4444',transition:'flex .4s'}}/>}
                          </div>
                        </div>

                        {/* Row 1: Total KWs | Rank #1 | Page 1 | AIO */}
                        {(()=>{
                          const AIO_BY_CAT:Record<string,number> = Object.fromEntries(Object.keys(CAT_STATS).map(c=>[c,AIO_KEYWORDS.filter(r=>r.cat===c).length]));
                          const aioVal = AIO_BY_CAT[cat]??0;
                          return (
                            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',borderBottom:'1px solid var(--border)'}}>
                              {[
                                {label:'Total KWs',val:String(s.total),color:'var(--text)',sub:null},
                                {label:'Rank #1',val:String(s.rank1),color:'#059669',sub:`${(s.rank1/s.total*100).toFixed(0)}%`},
                                {label:'Page 1',val:String(s.valid),color:'#1A56DB',sub:`${p1pct.toFixed(0)}%`},
                                {label:'AIO',val:String(aioVal),color:'#4338CA',sub:`${(aioVal/s.total*100).toFixed(0)}%`},
                              ].map((m,i)=>(
                                <div key={i} style={{padding:'9px 8px',textAlign:'center',borderRight:i<3?'1px solid var(--border)':undefined}}>
                                  <div style={{fontSize:15,fontWeight:900,color:m.color,fontFamily:"'DM Mono',monospace",lineHeight:1}}>{m.val}</div>
                                  {m.sub&&<div style={{fontSize:9,color:'var(--text2)',marginTop:1,fontFamily:"'DM Mono',monospace",fontWeight:800}}>{m.sub}</div>}
                                  <div style={{fontSize:7,color:'var(--text3)',marginTop:3,textTransform:'uppercase',letterSpacing:'.07em',fontWeight:700}}>{m.label}</div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Row 2: Gaining | Declining | Stable | Not Ranking | Avg Rank */}
                        <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',borderBottom:'1px solid var(--border)'}}>
                          {[
                            {label:'↑ Gaining',val:w.improving,color:'#059669',pct:(w.improving/totalTracked*100).toFixed(0)+'%'},
                            {label:'↓ Declining',val:w.declining,color:'#DC2626',pct:(w.declining/totalTracked*100).toFixed(0)+'%'},
                            {label:'→ Stable',val:w.stable,color:'#64748B',pct:(w.stable/totalTracked*100).toFixed(0)+'%'},
                            {label:'Not Ranking',val:s.not_ranking,color:s.not_ranking>0?'#B45309':'var(--text3)',pct:null},
                            {label:'Avg Rank',val:`#${s.avg_rank.toFixed(1)}`,color:s.avg_rank<=3?'#059669':s.avg_rank<=7?'#B45309':'#DC2626',pct:null},
                          ].map((m,i)=>(
                            <div key={i} style={{padding:'8px 6px',textAlign:'center',borderRight:i<4?'1px solid var(--border)':undefined}}>
                              <div style={{fontSize:12,fontWeight:900,color:m.color,fontFamily:"'DM Mono',monospace",lineHeight:1}}>{m.val}</div>
                              {m.pct&&<div style={{fontSize:9,color:'var(--text2)',marginTop:1,fontFamily:"'DM Mono',monospace",fontWeight:800}}>{m.pct}</div>}
                              <div style={{fontSize:7,color:'var(--text3)',marginTop:2,textTransform:'uppercase',letterSpacing:'.06em',fontWeight:700}}>{m.label}</div>
                            </div>
                          ))}
                        </div>

                        {/* Page 1 trajectory */}
                        <div style={{padding:'7px 14px',borderBottom:'1px solid var(--border)',background:'rgba(26,86,219,.03)',display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
                          <span style={{fontSize:11,fontWeight:800,color:'#1A56DB',fontFamily:"'DM Mono',monospace"}}>{p1Aug26}</span>
                          <span style={{fontSize:9,color:'var(--text2)',fontWeight:800}}>on Page 1</span>
                          <span style={{fontSize:9,fontWeight:700,color:p1Wow>=0?'#059669':'#DC2626',fontFamily:"'DM Mono',monospace",background:p1Wow>=0?'rgba(5,150,105,.09)':'rgba(220,38,38,.08)',padding:'1px 5px',borderRadius:3}}>
                            {p1Wow>=0?'+':''}{p1Wow} vs Dec 02
                          </span>
                          <span style={{fontSize:9,fontWeight:700,color:p1Ytd>=0?'#059669':'#DC2626',fontFamily:"'DM Mono',monospace",background:p1Ytd>=0?'rgba(5,150,105,.09)':'rgba(220,38,38,.08)',padding:'1px 5px',borderRadius:3}}>
                            {p1Ytd>=0?'+':''}{p1Ytd} vs Dec 31
                          </span>
                        </div>

                        {/* Top Movers — flat by SV: top 3 gain + top 3 loss across all funnels */}
                        {(()=>{
                          const fmtV=(v:number)=>v>=1000?`${(v/1000).toFixed(v>=10000?0:1)}K`:String(v);
                          const allEntries = (['TOFU','MOFU','BOFU'] as const).flatMap(f=>
                            (fm[f]||[]).map(m=>({...m,funnel:f}))
                          );
                          const topGain = allEntries.filter(m=>m.d>0).sort((a,b)=>b.vol-a.vol).slice(0,3);
                          const topLoss = allEntries.filter(m=>m.d<0).sort((a,b)=>b.vol-a.vol).slice(0,3);
                          const rows = [...topGain,...topLoss];
                          if(rows.length===0) return null;
                          return (
                            <div style={{padding:'10px 13px 12px',flex:1}}>
                              <div style={{fontSize:8,fontWeight:800,color:'var(--text3)',letterSpacing:'.1em',textTransform:'uppercase',marginBottom:6}}>Top Movers · Dec 02→Dec 09</div>
                              {/* column headers */}
                              <div style={{display:'grid',gridTemplateColumns:'1fr 42px 36px 68px',gap:3,marginBottom:4,paddingLeft:14}}>
                                {['Keyword','Funnel','SV','Pos Prev→Curr'].map(h=>(
                                  <span key={h} style={{fontSize:7,fontWeight:700,color:'#94A3B8',letterSpacing:'.05em',textTransform:'uppercase',whiteSpace:'nowrap'}}>{h}</span>
                                ))}
                              </div>
                              <div style={{display:'flex',flexDirection:'column',gap:2}}>
                                {rows.map((m,i)=>{
                                  const isGain=m.d>0;
                                  const mColor=isGain?'#059669':'#DC2626';
                                  const mBg=isGain?'rgba(5,150,105,.06)':'rgba(220,38,38,.05)';
                                  const mBorder=isGain?'rgba(5,150,105,.16)':'rgba(220,38,38,.14)';
                                  const fc=FUNNEL_CFG[m.funnel];
                                  return (
                                    <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 42px 36px 68px',gap:3,
                                      alignItems:'center',padding:'3px 5px',background:mBg,
                                      border:`1px solid ${mBorder}`,borderRadius:4}}>
                                      <div style={{display:'flex',alignItems:'center',gap:4,minWidth:0}}>
                                        <span style={{fontSize:9,color:mColor,fontWeight:900,flexShrink:0}}>{isGain?'↑':'↓'}</span>
                                        <span style={{fontSize:8,color:'var(--text)',fontFamily:"'DM Mono',monospace",
                                          overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{m.kw}</span>
                                      </div>
                                      <span style={{fontSize:7,color:fc.text,fontWeight:800,background:fc.bg,
                                        padding:'1px 4px',borderRadius:3,textAlign:'center',border:`1px solid ${fc.border}`}}>{m.funnel}</span>
                                      <span style={{fontSize:7,color:'#64748B',fontFamily:"'DM Mono',monospace",textAlign:'right'}}>{fmtV(m.vol)}</span>
                                      <span style={{fontSize:8,fontWeight:800,color:mColor,fontFamily:"'DM Mono',monospace",textAlign:'right',whiteSpace:'nowrap'}}>
                                        {m.from===0?101:'#'+m.from}→{m.to===0?101:'#'+m.to}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <CatTrend />
        </div>

        {/* ═══ KEYWORD PERFORMANCE OVERVIEW ═══ */}
        <div className={`fn-tab-panel${activeTab==='kwperf'?' active':''}`}>
          <TabHead eyebrow="03 — KEYWORD PERFORMANCE" title="Keyword Performance" sub="Highest-volume keywords, #1 wins and funnel leaders" accent="#7C3AED" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={kwperfInsights} />


          <div className="fn-grid2">
            <div className="fn-card fn-kwcard">
              <div className="fn-card-head">
                <div className="fn-card-icon" style={{background:'rgba(217,48,37,.08)'}}>🎯</div>
                <span className="fn-card-title">Highest-Volume Keywords — Position Status</span>
                <span style={{fontSize:10,fontWeight:600,color:'var(--text3)',marginLeft:6,whiteSpace:'nowrap'}}>{TOP_VOL.length} Keywords</span>
                <span className="fn-card-meta">Dec 09, 2026</span>
              </div>
              <KwHead cls="fn-g7" cols={['Keyword','Category','SV','Funnel','Pos','WoW','50-Wk Trend']}/>
              <div className="fn-scroll-list fn-kwp">
                {TOP_VOL.map((d,i)=>{
                  const funnelLabel = d.funnel||'TOFU';
                  const funnelColor = funnelLabel==='BOFU'?'#7C3AED':funnelLabel==='MOFU'?'#0E7490':'#1A56DB';
                  const funnelBg = funnelLabel==='BOFU'?'rgba(124,58,237,.08)':funnelLabel==='MOFU'?'rgba(6,182,212,.08)':'rgba(26,86,219,.08)';
                  return (
                  <div key={i} className="fn-kw-row fn-g7">
                    <span className="fn-kw-name">{d.keyword}</span>
                    <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                    <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                    <span style={{fontSize:9,fontWeight:700,color:funnelColor,background:funnelBg,padding:'2px 6px',borderRadius:4,fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',width:72,textAlign:'center',flexShrink:0}}>{funnelLabel}</span>
                    <span className={`fn-kw-rank ${rankBadgeClass(d.current_rank)}`}>{d.current_rank??101}</span>
                    <span className={d.delta===999?(d.current_rank===null?'fn-delta-down':'fn-delta-up'):d.delta<0?'fn-delta-up':d.delta>0?'fn-delta-down':'fn-delta-flat'}>{d.delta===999?(d.current_rank===null?'↓101':'↑NEW'):d.delta<0?'↑'+Math.abs(d.delta):d.delta>0?'↓'+d.delta:'—'}</span>
                    <Spark ranks={d.ranks}/>
                  </div>
                  );
                })}
              </div>
            </div>
            <div className="fn-card fn-kwcard">
              <div className="fn-card-head">
                <div className="fn-card-icon" style={{background:'rgba(10,122,85,.08)'}}>✦</div>
                <span className="fn-card-title">High-Volume Rank #1 Wins</span>
                <span style={{fontSize:10,fontWeight:600,color:'var(--text3)',marginLeft:6,whiteSpace:'nowrap'}}>{RANK1_KEYWORDS.length} Keywords</span>
                <span className="fn-card-meta">Vol &gt; 1,000 &amp; currently #1 · Dec 09, 2026</span>
              </div>
              <KwHead cls="fn-g6" cols={['Keyword','Category','SV','Funnel','Pos','50-Wk Trend']}/>
              <div className="fn-scroll-list fn-kwp">
                {RANK1_KEYWORDS.map((d,i)=>{
                  const funnelLabel = (d as any).funnel||'TOFU';
                  const funnelColor = funnelLabel==='BOFU'?'#7C3AED':funnelLabel==='MOFU'?'#0E7490':'#1A56DB';
                  const funnelBg = funnelLabel==='BOFU'?'rgba(124,58,237,.08)':funnelLabel==='MOFU'?'rgba(6,182,212,.08)':'rgba(26,86,219,.08)';
                  return (
                  <div key={i} className="fn-kw-row fn-g6">
                    <span className="fn-kw-name">{d.keyword}</span>
                    <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                    <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                    <span style={{fontSize:9,fontWeight:700,color:funnelColor,background:funnelBg,padding:'2px 6px',borderRadius:4,fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',width:72,textAlign:'center',flexShrink:0}}>{funnelLabel}</span>
                    <span className="fn-kw-rank fn-r1">1</span>
                    <Spark ranks={d.ranks}/>
                  </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Top Position #1 Keywords by Funnel Stage ── */}
          <div className="fn-grid2" style={{marginBottom:16}}>
            {/* TOFU/MOFU @#1 */}
            <div className="fn-card fn-kwcard">
              <div className="fn-card-head">
                <div className="fn-card-icon" style={{background:'rgba(26,86,219,.1)'}}>🔵</div>
                <span className="fn-card-title">Top TOFU / MOFU Keywords — Position #1</span>
                <span style={{fontSize:10,fontWeight:600,color:'var(--text3)',marginLeft:6,whiteSpace:'nowrap'}}>{TOP_TOFU_R1_KWS.length} Keywords</span>
                <span className="fn-card-meta">Informational intent · sorted by search volume · Dec 09, 2026</span>
              </div>
              {/* per-category rank-1 TOFU/MOFU summary bar */}
              <div style={{display:'flex',gap:6,flexWrap:'wrap',padding:'6px 0 10px'}}>
                {Object.entries(CAT_STATS).map(([cat, s])=>{
                  const color = catColor(cat);
                  const label = cat.replace('Top Opportunities','Top Opps').replace('AI Cybersecurity','AI Cyber').replace('OT Security','OT Sec').replace('Quantum Security','Quantum');
                  return (
                    <div key={cat} style={{display:'flex',alignItems:'center',gap:4,background:'var(--surface2)',borderRadius:6,padding:'3px 8px',opacity:s.tofu_r1===0?.45:1}}>
                      <span style={{width:7,height:7,borderRadius:'50%',background:color,display:'inline-block',flexShrink:0}}></span>
                      <span style={{fontSize:10,fontWeight:700,color:'var(--text2)',fontFamily:"'DM Mono',monospace"}}>{label}</span>
                      <span style={{fontSize:11,fontWeight:800,color,fontFamily:"'DM Mono',monospace"}}>{s.tofu_r1}</span>
                    </div>
                  );
                })}
              </div>
              <KwHead cls="fn-g6" cols={['Keyword','Category','SV','Funnel','Pos','50-Wk Trend']}/>
              <div className="fn-scroll-list fn-kwp" style={{maxHeight:300}}>
                {TOP_TOFU_R1_KWS.map((d,i)=>(
                  <div key={i} className="fn-kw-row fn-g6">
                    <span className="fn-kw-name">{d.keyword}</span>
                    <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                    <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                    <span style={{fontSize:9,fontWeight:700,color:'var(--blue)',background:'rgba(26,86,219,.08)',padding:'2px 6px',borderRadius:4,fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',width:72,textAlign:'center',flexShrink:0}}>TOFU/MOFU</span>
                    <span className="fn-kw-rank fn-r1">1</span>
                    <Spark ranks={d.ranks}/>
                  </div>
                ))}
              </div>
            </div>

            {/* BOFU @#1 */}
            <div className="fn-card fn-kwcard">
              <div className="fn-card-head">
                <div className="fn-card-icon" style={{background:'rgba(124,58,237,.1)'}}>🟣</div>
                <span className="fn-card-title">Top BOFU Keywords — Position #1</span>
                <span style={{fontSize:10,fontWeight:600,color:'var(--text3)',marginLeft:6,whiteSpace:'nowrap'}}>{TOP_BOFU_R1_KWS.length} Keywords</span>
                <span className="fn-card-meta">Commercial / purchase intent · sorted by search volume · Dec 09, 2026</span>
              </div>
              {/* per-category rank-1 BOFU summary bar */}
              <div style={{display:'flex',gap:6,flexWrap:'wrap',padding:'6px 0 10px'}}>
                {Object.entries(CAT_STATS).map(([cat, s])=>{
                  const color = catColor(cat);
                  const label = cat.replace('Top Opportunities','Top Opps').replace('AI Cybersecurity','AI Cyber').replace('OT Security','OT Sec').replace('Quantum Security','Quantum');
                  return (
                    <div key={cat} style={{display:'flex',alignItems:'center',gap:4,background:'var(--surface2)',borderRadius:6,padding:'3px 8px',opacity:s.bofu_r1===0?.45:1}}>
                      <span style={{width:7,height:7,borderRadius:'50%',background:color,display:'inline-block',flexShrink:0}}></span>
                      <span style={{fontSize:10,fontWeight:700,color:'var(--text2)',fontFamily:"'DM Mono',monospace"}}>{label}</span>
                      <span style={{fontSize:11,fontWeight:800,color,fontFamily:"'DM Mono',monospace"}}>{s.bofu_r1}</span>
                    </div>
                  );
                })}
              </div>
              <KwHead cls="fn-g6" cols={['Keyword','Category','SV','Funnel','Pos','50-Wk Trend']}/>
              <div className="fn-scroll-list fn-kwp" style={{maxHeight:300}}>
                {TOP_BOFU_R1_KWS.map((d,i)=>(
                  <div key={i} className="fn-kw-row fn-g6">
                    <span className="fn-kw-name">{d.keyword}</span>
                    <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                    <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                    <span style={{fontSize:9,fontWeight:700,color:'var(--purple)',background:'rgba(124,58,237,.08)',padding:'2px 6px',borderRadius:4,fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',width:72,textAlign:'center',flexShrink:0}}>BOFU</span>
                    <span className="fn-kw-rank fn-r1">1</span>
                    <Spark ranks={d.ranks}/>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* ═══ POSITION TRACKER ═══ */}
        <div className={`fn-tab-panel${activeTab==='position'?' active':''}`}>
          <TabHead eyebrow="04 — KEYWORD POSITION INSIGHT" title="Keyword Position Insight" sub="Who is gaining, slipping, holding and swinging across all 932 keywords" accent="#1A56DB" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={posInsights} />
          {(()=>{
            const gainAll = POS_GAIN.slice(0,20);
            const lossAll = POS_LOSS.slice(0,20);
            const pf = (key:string)=>posFilter[key]||'All';
            const byCat = <T extends {category:string}>(key:string,arr:T[])=>pf(key)==='All'?arr:arr.filter(d=>d.category===pf(key));
            const gain = byCat('gain',gainAll);
            const loss = byCat('loss',lossAll);
            const solid = byCat('solid',solidR1);
            const vol = byCat('vol',volatileKws);
            const chips = (key:string,arr:{category:string}[])=>{
              const counts: Record<string,number> = {};
              arr.forEach(d=>{counts[d.category]=(counts[d.category]||0)+1;});
              const cats = Object.entries(counts).sort((a,b)=>b[1]-a[1]);
              const btn = (label:string,val:string,n:number,color:string)=>{
                const on = pf(key)===val;
                return (<button key={val} type="button" onClick={()=>setPosFilter(f=>({...f,[key]:val}))} aria-pressed={on} className="fn-catchip" style={{borderColor:on?color:'var(--border)',background:on?color:'transparent',color:on?'#fff':'var(--text2)'}}>
                  {val!=='All'&&<span style={{width:6,height:6,borderRadius:'50%',background:on?'#fff':color,display:'inline-block'}}></span>}
                  {label}<b>{n}</b>
                </button>);
              };
              return (<div className="fn-catchips">{btn('All','All',arr.length,'#334155')}{cats.map(([c,n])=>btn(shortCat(c),c,n,catColor(c)))}</div>);
            };
            const shortCat = (c:string)=>c.replace('Top Opportunities','Top Opps');
            const empty = (<div style={{padding:'26px 10px',textAlign:'center',fontSize:12,fontWeight:700,color:'var(--text3)'}}>No keywords in this view</div>);
            const pill = (n:number,color:string,bg:string)=>(<span style={{fontSize:11,fontWeight:800,color,background:bg,borderRadius:12,padding:'3px 10px',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap'}}>{n} keywords</span>);
            return (<>
              <div className="fn-grid2">
                <div className="fn-card fn-card-green fn-kwcard">
                  <div className="fn-card-head">
                    <div className="fn-card-icon" style={{background:'rgba(10,122,85,.14)'}}>🚀</div>
                    <span className="fn-card-title">Top Gainers — Biggest Rank Improvements</span>
                    {pill(gain.length,'#0A7A55','rgba(10,122,85,.12)')}
                  </div>
                  <div className="fn-card-meta" style={{marginBottom:8}}>Top 20 · Dec 02 → Dec 09, 2026 · sorted by positions gained</div>
                  {chips('gain',gainAll)}
                  <KwHead cls="fn-p7" cols={['Keyword','Category','SV','Prev → Curr','Pos','Δ','50-Wk Trend']}/>
                  <div className="fn-scroll-list fn-posl">
                    {gain.length===0?empty:gain.map((d,i)=>(
                      <div key={i} className="fn-mover-row fn-mover-up fn-p7">
                        <span className="fn-mover-kw">{d.keyword}</span>
                        <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{fontSize:8}}>{shortCat(d.category)}</span>
                        <span className="fn-kw-vol">{fmtVol(d.vol)}</span>
                        <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',fontWeight:700}}>#{d.prev}→#{d.cur}</span>
                        <span className={`fn-kw-rank ${rankBadgeClass(d.cur>100?null:d.cur)}`}>{d.cur}</span>
                        <span className="fn-mover-delta fn-mover-delta-up">↑{d.prev-d.cur}</span>
                        <Spark ranks={d.ranks}/>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="fn-card fn-card-red fn-kwcard">
                  <div className="fn-card-head">
                    <div className="fn-card-icon" style={{background:'rgba(217,48,37,.12)'}}>⚡</div>
                    <span className="fn-card-title">Top Decliners — Biggest Rank Drops</span>
                    {pill(loss.length,'#D93025','rgba(217,48,37,.1)')}
                  </div>
                  <div className="fn-card-meta" style={{marginBottom:8}}>Top 20 · Dec 02 → Dec 09, 2026 · sorted by positions lost</div>
                  {chips('loss',lossAll)}
                  <KwHead cls="fn-p7" cols={['Keyword','Category','SV','Prev → Curr','Pos','Δ','50-Wk Trend']}/>
                  <div className="fn-scroll-list fn-posl">
                    {loss.length===0?empty:loss.map((d,i)=>(
                      <div key={i} className="fn-mover-row fn-mover-down fn-p7">
                        <span className="fn-mover-kw">{d.keyword}</span>
                        <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{fontSize:8}}>{shortCat(d.category)}</span>
                        <span className="fn-kw-vol">{fmtVol(d.vol)}</span>
                        <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',fontWeight:700}}>#{d.prev}→#{d.cur}</span>
                        <span className={`fn-kw-rank ${rankBadgeClass(d.cur>100?null:d.cur)}`}>{d.cur}</span>
                        <span className="fn-mover-delta fn-mover-delta-down">{d.cur>100?'→101':`↓${d.cur-d.prev}`}</span>
                        <Spark ranks={d.ranks}/>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="fn-grid2">
                <div className="fn-card fn-card-blue fn-kwcard">
                  <div className="fn-card-head">
                    <div className="fn-card-icon" style={{background:'rgba(10,122,85,.14)'}}>🏆</div>
                    <span className="fn-card-title">Rock-Solid Rank #1 — Consistent Holders</span>
                    {pill(solid.length,'#1A56DB','rgba(26,86,219,.1)')}
                  </div>
                  <div className="fn-card-meta" style={{marginBottom:8}}>Ranked #1 on Dec 09 and #1 for 24+ of 50 weeks (Dec 31 → Dec 09) · {solidR1.length} keywords</div>
                  {chips('solid',solidR1)}
                  <KwHead cls="fn-p6" cols={['Keyword','Category','SV','#1 Weeks','Pos','50-Wk Trend']}/>
                  <div className="fn-scroll-list fn-posl">
                    {solid.length===0?empty:solid.map((d,i)=>(
                      <div key={i} className="fn-kw-row fn-p6">
                        <span className="fn-kw-name">{d.keyword}</span>
                        <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{fontSize:8,flexShrink:0}}>{shortCat(d.category)}</span>
                        <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                        <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace",whiteSpace:'nowrap',fontWeight:700}}>{d.r1weeks}/49 wks</span>
                        <span className="fn-kw-rank fn-r1">1</span>
                        <Spark ranks={d.ranks}/>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="fn-card fn-card-amber fn-kwcard">
                  <div className="fn-card-head">
                    <div className="fn-card-icon" style={{background:'rgba(180,83,9,.14)'}}>⚠</div>
                    <span className="fn-card-title">Volatile Keywords — High SERP Instability</span>
                    {pill(vol.length,'#B45309','rgba(180,83,9,.12)')}
                  </div>
                  {chips('vol',volatileKws)}
                  <KwHead cls="fn-p5" cols={['Keyword','Category','SV','Rev.','50-Wk Trend']}/>
                  <div className="fn-scroll-list fn-posl">
                    {vol.length===0?empty:vol.map((d,i)=>(
                      <div key={i} className="fn-kw-row fn-p5">
                        <span className="fn-kw-name">{d.keyword}</span>
                        <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{fontSize:8,flexShrink:0}}>{shortCat(d.category)}</span>
                        <span className="fn-kw-vol">{fmtVol(d.vol_jan26)}</span>
                        <span className="fn-kw-rank fn-r3" title={`${d.reversals} direction reversals · ${d.swings} moves of 5+ positions`}>{d.reversals}</span>
                        <Spark ranks={d.ranks}/>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>);
          })()}
        </div>


        {/* ═══ CATEGORIES ═══ */}
        <div className={`fn-tab-panel${activeTab==='categories'?' active':''}`}>
          <TabHead eyebrow="05 — BY CATEGORY" title="By Category" sub="Keyword position tables for each product category" accent="#0A7A55" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={catInsights} />
          {(()=>{
            const isBacklinkView = selectedCat === 'Backlink KWs' || selectedCat === 'No Backlink KWs';
            const FUNNELS: Array<'All'|'TOFU'|'MOFU'|'BOFU'> = ['All','TOFU','MOFU','BOFU'];
            const FUNNEL_STYLE: Record<string,{active:string;activeBg:string;border:string}> = {
              All:  {active:'var(--text)',  activeBg:'var(--surface2)', border:'var(--border)'},
              TOFU: {active:'#1A56DB', activeBg:'rgba(26,86,219,.1)',  border:'rgba(26,86,219,.3)'},
              MOFU: {active:'#0E7490', activeBg:'rgba(6,182,212,.1)',  border:'rgba(6,182,212,.3)'},
              BOFU: {active:'#7C3AED', activeBg:'rgba(124,58,237,.1)', border:'rgba(124,58,237,.3)'},
            };
            const RANK_FILTERS: Array<'All'|'Rank1'|'Page1'|'Page2_10'|'NotRanking'|'Funnel'> = ['All','Rank1','Page1','Page2_10','NotRanking','Funnel'];
            const RANK_LABELS: Record<string,string> = {All:'All',Rank1:'Rank 1',Page1:'Page 1',Page2_10:'Page 2–10',NotRanking:'Not Ranking',Funnel:'FUNNEL'};
            const RANK_STYLE: Record<string,{active:string;activeBg:string;border:string}> = {
              All:        {active:'var(--text)',  activeBg:'var(--surface2)',          border:'var(--border)'},
              Rank1:      {active:'#059669',      activeBg:'rgba(5,150,105,.1)',       border:'rgba(5,150,105,.3)'},
              Page1:      {active:'#1A56DB',      activeBg:'rgba(26,86,219,.1)',       border:'rgba(26,86,219,.3)'},
              Page2_10:   {active:'#0E7490',      activeBg:'rgba(6,182,212,.1)',       border:'rgba(6,182,212,.3)'},
              NotRanking: {active:'#DC2626',      activeBg:'rgba(220,38,38,.1)',       border:'rgba(220,38,38,.3)'},
              Funnel:     {active:'#B45309',      activeBg:'rgba(180,83,9,.1)',        border:'rgba(180,83,9,.3)'},
            };
            const BL_FUNNEL_STYLE: Record<string,{active:string;activeBg:string;border:string}> = {
              TOFU: {active:'#1A56DB', activeBg:'rgba(26,86,219,.1)',  border:'rgba(26,86,219,.3)'},
              MOFU: {active:'#0E7490', activeBg:'rgba(6,182,212,.1)',  border:'rgba(6,182,212,.3)'},
              BOFU: {active:'#7C3AED', activeBg:'rgba(124,58,237,.1)', border:'rgba(124,58,237,.3)'},
            };

            // ── Backlink/No Backlink branch ──────────────────────────────────────────
            if (isBacklinkView) {
const baseKws = selectedCat === 'Backlink KWs' ? BACKLINK_KWS : NO_BACKLINK_KWS;
              const getFunnel = (kw: KW) => (kw as any).funnel || 'TOFU';
              let blDisplay: KW[];
              if (selectedRankFilter === 'Rank1') {
                blDisplay = baseKws.filter(kw => kw.current_rank === 1).sort((a,b)=>b.vol_jan26-a.vol_jan26);
              } else if (selectedRankFilter === 'Page1') {
                blDisplay = baseKws.filter(kw => kw.current_rank !== null && kw.current_rank >= 1 && kw.current_rank <= 10).sort((a,b)=>b.vol_jan26-a.vol_jan26);
              } else if (selectedRankFilter === 'Page2_10') {
                blDisplay = baseKws.filter(kw => kw.current_rank !== null && kw.current_rank >= 11 && kw.current_rank <= 100).sort((a,b)=>b.vol_jan26-a.vol_jan26);
              } else if (selectedRankFilter === 'NotRanking') {
                blDisplay = baseKws.filter(kw => kw.current_rank === null).sort((a,b)=>b.vol_jan26-a.vol_jan26);
              } else if (selectedRankFilter === 'Funnel') {
                blDisplay = baseKws.filter(kw => getFunnel(kw) === selectedBlFunnel).sort((a,b)=>b.vol_jan26-a.vol_jan26);
              } else {
                blDisplay = [...baseKws].sort((a,b)=>b.vol_jan26-a.vol_jan26);
              }
              const rankCounts: Record<string,number> = {
                Rank1: baseKws.filter(kw=>kw.current_rank===1).length,
                Page1: baseKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=1&&kw.current_rank<=10).length,
                Page2_10: baseKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=11&&kw.current_rank<=100).length,
                NotRanking: baseKws.filter(kw=>kw.current_rank===null).length,
                Funnel: baseKws.filter(kw=>getFunnel(kw)===selectedBlFunnel).length,
              };
              const blFunnelCounts: Record<string,number> = {
                TOFU: baseKws.filter(kw=>getFunnel(kw)==='TOFU').length,
                MOFU: baseKws.filter(kw=>getFunnel(kw)==='MOFU').length,
                BOFU: baseKws.filter(kw=>getFunnel(kw)==='BOFU').length,
              };

              function buildBacklinkTableHtml(kws: KW[]): string {
                kws = sortKws(kws, catSort);
                function sparklineSvg(ranks: (number|null)[]): string {
                  const W = 120, H = 28, NR = 101;
                  const mapped = ranks.map(r => (r === null || r === undefined) ? NR : r);
                  const anyRanked = mapped.some(r => r < NR);
                  if (!anyRanked) return `<svg width="${W}" height="${H}"></svg>`;
                  const maxR = Math.max(...mapped);
                  const pts: string[] = [];
                  mapped.forEach((r, i) => {
                    const x = (i / (mapped.length - 1)) * (W - 4) + 2;
                    const y = maxR === 1 ? 2 : ((r - 1) / (maxR - 1)) * (H - 4) + 2;
                    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
                  });
                  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.join(' ')}" fill="none" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[pts.length-1].split(',')[0]}" cy="${pts[pts.length-1].split(',')[1]}" r="2.5" fill="#1E293B"/></svg>`;
                }
                function cellStyle(r: number | null): string {
                  if (r === null || r === undefined) return 'text-align:center;color:#94A3B8;font-size:11px;font-family:\'DM Mono\',monospace;font-weight:600';
                  const bg = rankColor(r);
                  const col = rankTextColor(r);
                  return `text-align:center;background:${bg};color:${col};font-weight:700;font-size:12px;font-family:'DM Mono',monospace`;
                }
                const funnelBadge = (f: string) => {
                  const colors: Record<string,string> = {TOFU:'#1A56DB',MOFU:'#0E7490',BOFU:'#7C3AED'};
                  const bgs: Record<string,string> = {TOFU:'rgba(26,86,219,.1)',MOFU:'rgba(6,182,212,.1)',BOFU:'rgba(124,58,237,.1)'};
                  const c = colors[f]||'#64748B', b = bgs[f]||'transparent';
                  return `<span style="font-size:9px;font-weight:800;padding:2px 6px;border-radius:4px;background:${b};color:${c};letter-spacing:.04em;font-family:'DM Mono',monospace">${f}</span>`;
                };
                const catBadge = (cat: string) => {
                  const short = cat.replace('Top Opportunities','Top Opps').replace('AI Cybersecurity','AI Cyber').replace('Quantum Security','Quantum').replace('OT Security','OT Sec').replace('Zero Trust','ZeroTrust');
                  return `<span style="font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;background:rgba(100,116,139,.1);color:#475569;white-space:nowrap">${short}</span>`;
                };
                return `<table style="width:100%;border-collapse:collapse;font-size:12px">
                  <thead><tr style="border-bottom:2px solid #E2E8F0">
                    <th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;min-width:160px">Keyword</th>
                    <th style="text-align:left;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Category</th>
                    <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Funnel</th>
                    <th style="text-align:right;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">SV</th>
                    <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Dec 02<br/><span style="font-weight:500;font-size:9px">Prev Week</span></th>
                    <th style="text-align:center;padding:8px 12px;font-size:10px;font-weight:700;color:#1A56DB;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">Dec 09<br/><span style="font-weight:500;font-size:9px">Latest</span></th>
                    <th style="text-align:center;padding:8px 16px;font-size:10px;font-weight:700;color:#64748B;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap">50-Week Trend<br/><span style="font-weight:500;font-size:9px">Dec → Dec 09</span></th>
                  </tr></thead>
                  <tbody>
                  ${kws.map((d,i) => {
                    const sep02 = d.ranks[48] ?? null;
                                    const sep09 = d.ranks[49] ?? d.current_rank;
                    const vol = d.vol_jan26 >= 1000 ? `${(d.vol_jan26/1000).toFixed(d.vol_jan26>=10000?0:1)}K` : d.vol_jan26 > 0 ? String(d.vol_jan26) : '—';
                    const funnel = (d as any).funnel || 'TOFU';
                    const cat = (d as any).category || '';
                    return `<tr style="border-bottom:1px solid #F1F5F9;background:${i%2===0?'#ffffff':'#FAFBFC'}">
                      <td style="padding:7px 12px;font-weight:700;color:#0F172A;white-space:nowrap">${d.keyword}</td>
                      <td style="padding:7px 12px;white-space:nowrap">${catBadge(cat)}</td>
                      <td style="padding:7px 12px;text-align:center">${funnelBadge(funnel)}</td>
                      <td style="padding:7px 12px;text-align:right;font-size:11px;font-family:'DM Mono',monospace;font-weight:600;color:#64748B;white-space:nowrap">${vol}</td>
                      <td style="${cellStyle(sep02)};padding:7px 12px">${sep02??101}</td>
                      <td style="${cellStyle(sep09)};padding:7px 12px;border:1.5px solid rgba(26,86,219,.25)">${sep09??101}</td>
                      <td style="padding:5px 16px;text-align:center">${sparklineSvg(d.ranks)}</td>
                    </tr>`;
                  }).join('')}
                  </tbody>
                </table>`;
              }

              return (
                <div className="fn-card fn-full" style={{marginBottom:14}}>
                  <div className="fn-card-head" style={{flexWrap:'wrap',gap:8}}>
                    <div className="fn-card-icon" style={{background:'rgba(26,86,219,.1)'}}>🔗</div>
                    <span className="fn-card-title">Category Deep-Dive — Keyword Position Table</span>
                    <span className="fn-card-meta">Select category:</span>
                    <select
                      className="fn-select"
                      value={selectedCat}
                      onChange={e=>{setSelectedCat(e.target.value);setSelectedFunnel('All');setSelectedRankFilter('All');setSelectedBlFunnel('TOFU');}}
                    >
                      <option value="NGFW">NGFW (141 keywords)</option>
                      <option value="SD-WAN">SD-WAN (130 keywords)</option>
                      <option value="NAC">NAC (80 keywords)</option>
                      <option value="Zero Trust">Zero Trust (20 keywords)</option>
                      <option value="Top Opportunities">Top Opportunities (49 keywords)</option>
                      <option value="AI Cybersecurity">AI Cybersecurity (136 keywords) 🆕</option>
                      <option value="OT Security">OT Security (46 keywords) 🆕</option>
                      <option value="Quantum Security">Quantum Security (28 keywords) 🆕</option>
                      <option value="SASE">SASE (30 keywords) 🆕</option>
                    <option value="Cloud Security">Cloud Security (157 keywords) 🆕</option>
                    <option value="SecOps">SecOps (115 keywords) 🆕</option>
                      <option value="Backlink KWs">Backlink KWs ({BACKLINK_KWS.length} keywords) 🔗</option>
                      <option value="No Backlink KWs">No Backlink KWs ({NO_BACKLINK_KWS.length} keywords) 🔗</option>
                    </select>
                    {/* Rank + Funnel filter pills */}
                    <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                      {RANK_FILTERS.map(rf=>{
                        const isActive = selectedRankFilter===rf;
                        const rs = RANK_STYLE[rf];
                        const count = rf==='All' ? baseKws.length : rankCounts[rf as keyof typeof rankCounts]??0;
                        return (
                          <button key={rf} onClick={()=>setSelectedRankFilter(rf)} style={{
                            fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:6,cursor:'pointer',
                            border:`1.5px solid ${isActive?rs.border:'var(--border)'}`,
                            background:isActive?rs.activeBg:'transparent',
                            color:isActive?rs.active:'var(--text3)',
                            fontFamily:"'DM Mono',monospace",letterSpacing:'.04em',
                            transition:'all .15s',whiteSpace:'nowrap',
                          }}>
                            {RANK_LABELS[rf]}{rf!=='Funnel'&&<span style={{marginLeft:4,fontSize:9,opacity:.75}}>({count})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {/* TOFU / MOFU / BOFU sub-pills — only when FUNNEL is active */}
                  {selectedRankFilter === 'Funnel' && (
                    <div style={{display:'flex',gap:6,padding:'8px 0 4px',borderTop:'1px solid var(--border)'}}>
                      {(['TOFU','MOFU','BOFU'] as const).map(f=>{
                        const isActive = selectedBlFunnel===f;
                        const fs = BL_FUNNEL_STYLE[f];
                        return (
                          <button key={f} onClick={()=>setSelectedBlFunnel(f)} style={{
                            fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:6,cursor:'pointer',
                            border:`1.5px solid ${isActive?fs.border:'var(--border)'}`,
                            background:isActive?fs.activeBg:'transparent',
                            color:isActive?fs.active:'var(--text3)',
                            fontFamily:"'DM Mono',monospace",letterSpacing:'.04em',
                            transition:'all .15s',
                          }}>
                            {f}<span style={{marginLeft:4,fontSize:9,opacity:.75}}>({blFunnelCounts[f]})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div style={{display:'flex',gap:10,marginBottom:10,flexWrap:'wrap'}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontSize:10,fontWeight:800,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.06em'}}>Sort by</span>
                    <select className="fn-select" value={catSort} onChange={e=>setCatSort(e.target.value)} aria-label="Sort keywords">
                      {SORT_OPTIONS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </div>
                  <div style={{marginLeft:'auto',fontSize:9,color:'var(--text3)',alignSelf:'center',fontFamily:"'DM Mono',monospace"}}>
                      showing {blDisplay.length} of {baseKws.length} keywords
                    </div>
                  </div>
                  {blDisplay.length === 0 && (
                    <div style={{padding:'20px',textAlign:'center',color:'var(--text3)',fontSize:12}}>
                      No keywords match this filter for {selectedCat}
                    </div>
                  )}
                  <div style={{overflowX:'auto'}} dangerouslySetInnerHTML={{__html: buildBacklinkTableHtml(blDisplay.filter(kw=>!(selectedCat==='No Backlink KWs'&&kw.category==='Top Opportunities'&&['wan','sdwan','firewalls','what is a firewall'].includes(kw.keyword.trim().toLowerCase()))))}} />
                </div>
              );
            }

            // ── Standard category branch ─────────────────────────────────────────────
            const allKws = CAT_KEYWORDS[selectedCat]||[];
            const DUP_ONLY: Record<string,string> = {NGFW:'network security firewall',NAC:'iot network security'};
            const dedupeCatRows = (cat:string,rows:KW[])=>{
              if(cat==='Cloud Security'||cat==='SecOps'){
                const seenKw = new Set<string>();
                return rows.filter(k=>{ const key=k.keyword.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim().toLowerCase(); if(seenKw.has(key)) return false; seenKw.add(key); return true; });
              }
              const target = DUP_ONLY[cat]; if(!target) return rows;
              let seen = false;
              return rows.filter(k=>{ if(k.keyword.trim().toLowerCase()!==target) return true; if(seen) return false; seen=true; return true; });
            };
            const getKwFunnel = (kw: KW) => (kw as any).funnel || KW_FUNNEL_MAP[kw.keyword.toLowerCase()] || 'TOFU';

            let displayKws: KW[];
            if (selectedRankFilter === 'Rank1') {
              displayKws = allKws.filter(kw=>kw.current_rank===1).sort((a,b)=>b.vol_jan26-a.vol_jan26);
            } else if (selectedRankFilter === 'Page1') {
              displayKws = allKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=1&&kw.current_rank<=10).sort((a,b)=>b.vol_jan26-a.vol_jan26);
            } else if (selectedRankFilter === 'Page2_10') {
              displayKws = allKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=11&&kw.current_rank<=100).sort((a,b)=>b.vol_jan26-a.vol_jan26);
            } else if (selectedRankFilter === 'NotRanking') {
              displayKws = allKws.filter(kw=>kw.current_rank===null).sort((a,b)=>b.vol_jan26-a.vol_jan26);
            } else if (selectedRankFilter === 'Funnel') {
              displayKws = allKws.filter(kw=>getKwFunnel(kw)===selectedBlFunnel).sort((a,b)=>b.vol_jan26-a.vol_jan26);
            } else {
              displayKws = [...allKws].sort((a,b)=>b.vol_jan26-a.vol_jan26);
            }

            const catRankCounts: Record<string,number> = {
              Rank1:      allKws.filter(kw=>kw.current_rank===1).length,
              Page1:      allKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=1&&kw.current_rank<=10).length,
              Page2_10:   allKws.filter(kw=>kw.current_rank!==null&&kw.current_rank>=11&&kw.current_rank<=100).length,
              NotRanking: allKws.filter(kw=>kw.current_rank===null).length,
              Funnel:     allKws.filter(kw=>getKwFunnel(kw)===selectedBlFunnel).length,
            };
            const catFunnelCounts: Record<string,number> = {
              TOFU: allKws.filter(kw=>getKwFunnel(kw)==='TOFU').length,
              MOFU: allKws.filter(kw=>getKwFunnel(kw)==='MOFU').length,
              BOFU: allKws.filter(kw=>getKwFunnel(kw)==='BOFU').length,
            };

            return (
              <div className="fn-card fn-full" style={{marginBottom:14}}>
                <div className="fn-card-head" style={{flexWrap:'wrap',gap:8}}>
                  <div className="fn-card-icon" style={{background:'rgba(26,86,219,.1)'}}>◫</div>
                  <span className="fn-card-title">Category Deep-Dive — Keyword Position Table</span>
                  <span className="fn-card-meta">Select category:</span>
                  <select
                    className="fn-select"
                    value={selectedCat}
                    onChange={e=>{setSelectedCat(e.target.value);setSelectedFunnel('All');setSelectedRankFilter('All');setSelectedBlFunnel('TOFU');}}
                  >
                    <option value="NGFW">NGFW (141 keywords)</option>
                    <option value="SD-WAN">SD-WAN (130 keywords)</option>
                    <option value="NAC">NAC (80 keywords)</option>
                    <option value="Zero Trust">Zero Trust (20 keywords)</option>
                    <option value="Top Opportunities">Top Opportunities (49 keywords)</option>
                    <option value="AI Cybersecurity">AI Cybersecurity (136 keywords) 🆕</option>
                    <option value="OT Security">OT Security (46 keywords) 🆕</option>
                    <option value="Quantum Security">Quantum Security (28 keywords) 🆕</option>
                    <option value="SASE">SASE (30 keywords) 🆕</option>
                    <option value="Cloud Security">Cloud Security (157 keywords) 🆕</option>
                    <option value="SecOps">SecOps (115 keywords) 🆕</option>
                    <option value="Backlink KWs">Backlink KWs ({BACKLINK_KWS.length} keywords) 🔗</option>
                    <option value="No Backlink KWs">No Backlink KWs ({NO_BACKLINK_KWS.length} keywords) 🔗</option>
                  </select>
                  {/* Rank + Funnel filter pills — same structure as Backlink branch */}
                  <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                    {RANK_FILTERS.map(rf=>{
                      const isActive = selectedRankFilter===rf;
                      const rs = RANK_STYLE[rf];
                                            const count = rf==='All' ? (CAT_STATS[selectedCat]?.total ?? allKws.length) : catRankCounts[rf as keyof typeof catRankCounts]??0;
                      return (
                        <button key={rf} onClick={()=>setSelectedRankFilter(rf)} style={{
                          fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:6,cursor:'pointer',
                          border:`1.5px solid ${isActive?rs.border:'var(--border)'}`,
                          background:isActive?rs.activeBg:'transparent',
                          color:isActive?rs.active:'var(--text3)',
                          fontFamily:"'DM Mono',monospace",letterSpacing:'.04em',
                          transition:'all .15s',whiteSpace:'nowrap',
                        }}>
                          {RANK_LABELS[rf]}{rf!=='Funnel'&&<span style={{marginLeft:4,fontSize:9,opacity:.75}}>({count})</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {/* TOFU / MOFU / BOFU sub-pills — only when FUNNEL is active */}
                {selectedRankFilter === 'Funnel' && (
                  <div style={{display:'flex',gap:6,padding:'8px 0 4px',borderTop:'1px solid var(--border)'}}>
                    {(['TOFU','MOFU','BOFU'] as const).map(f=>{
                      const isActive = selectedBlFunnel===f;
                      const fs = BL_FUNNEL_STYLE[f];
                      return (
                        <button key={f} onClick={()=>setSelectedBlFunnel(f)} style={{
                          fontSize:10,fontWeight:800,padding:'4px 10px',borderRadius:6,cursor:'pointer',
                          border:`1.5px solid ${isActive?fs.border:'var(--border)'}`,
                          background:isActive?fs.activeBg:'transparent',
                          color:isActive?fs.active:'var(--text3)',
                          fontFamily:"'DM Mono',monospace",letterSpacing:'.04em',
                          transition:'all .15s',
                        }}>
                          {f}<span style={{marginLeft:4,fontSize:9,opacity:.75}}>({catFunnelCounts[f]})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div style={{display:'flex',gap:10,marginBottom:10,flexWrap:'wrap'}}>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontSize:10,fontWeight:800,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.06em'}}>Sort by</span>
                    <select className="fn-select" value={catSort} onChange={e=>setCatSort(e.target.value)} aria-label="Sort keywords">
                      {SORT_OPTIONS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </div>
                  <div style={{marginLeft:'auto',fontSize:9,color:'var(--text3)',alignSelf:'center',fontFamily:"'DM Mono',monospace"}}>
                    {(()=>{
                                            const dispTotal = allKws.length;
                      const dispShowing = selectedRankFilter==='All'?dispTotal:displayKws.length;
                      return `showing ${dispShowing} of ${dispTotal} keywords`;
                    })()}
                  </div>
                </div>
                {displayKws.length === 0 && (
                  <div style={{padding:'20px',textAlign:'center',color:'var(--text3)',fontSize:12}}>
                    No keywords match this filter for {selectedCat}
                  </div>
                )}
                <div style={{overflowX:'auto'}} dangerouslySetInnerHTML={{__html: buildCatTableHtml(dedupeCatRows(selectedCat,displayKws))}} />
              </div>
            );
          })()}
        </div>

        {/* ═══ TOP RISK ═══ */}
        <div className={`fn-tab-panel${activeTab==='risk'?' active':''}`}>
          <TabHead eyebrow="06 — TOP RISK" title="Top Risk" sub="Not-ranking and declining keywords that need action" accent="#D93025" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={riskInsights} />
          {/* Headline Risk Banner */}
          <div className="fn-card fn-full" style={{marginBottom:16,background:'linear-gradient(135deg,rgba(217,48,37,.06) 0%,rgba(183,28,28,.03) 100%)',border:'1.5px solid rgba(217,48,37,.25)'}}>
            <div style={{display:'flex',alignItems:'center',gap:18,padding:'4px 0'}}>
              <div style={{width:56,height:56,borderRadius:14,background:'rgba(217,48,37,.12)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:26,flexShrink:0}}>⚠</div>
              <div style={{flex:1}}>
                <div style={{fontSize:11,fontWeight:700,color:'var(--red)',fontFamily:"'DM Mono',monospace",textTransform:'uppercase',letterSpacing:'.08em',marginBottom:3}}>Primary SEO Risk — Dec 09, 2026</div>
                <div style={{fontSize:20,fontWeight:800,color:'#0F172A',letterSpacing:'-.3px',marginBottom:4}}>"what is phishing" — <span style={{color:'var(--red)'}}>Not Ranking · 74K SV</span> · Highest-Volume NR Keyword</div>
                <div style={{fontSize:12,color:'var(--text3)',lineHeight:1.5}}>"what is phishing" (74K SV) is still not ranking after dropping out of the SERP from #8, alongside "quantum computing" (74K SV). New drop-offs this week include "iam" (33.1K SV, was #23), "iot" (27.1K SV, was #25) and "phishing definition" (27.1K SV, was #24), while "cloud security tips" (823K SV) slipped from #1 to #13 and "zero day" (368K SV) fell from #6 to #23. {RISK.notRanking} of 932 keywords are not ranking and {RISK.decliners} declined week over week. {RISK.mostAffected.cat} is the most affected category ({RISK.mostAffected.declining} declining · {RISK.mostAffected.notRanking} not ranking). Immediate action required on NR high-volume keywords and AI Cybersecurity content coverage ({CAT_STATS['AI Cybersecurity'].not_ranking} of {CAT_STATS['AI Cybersecurity'].total} not ranking).</div>
              </div>
              <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4,padding:'12px 20px',background:'rgba(217,48,37,.08)',borderRadius:12,border:'1.5px solid rgba(217,48,37,.2)',flexShrink:0}}>
                <div style={{fontSize:36,fontWeight:900,color:'var(--red)',fontFamily:"'DM Mono',monospace",lineHeight:1}}>101</div>
                <div style={{fontSize:9,fontWeight:700,color:'var(--red)',fontFamily:"'DM Mono',monospace",textTransform:'uppercase',letterSpacing:'.06em'}}>what is phishing</div>
                <div style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace",marginTop:2}}>74K vol/mo</div>
              </div>
            </div>
          </div>

          {/* Risk KPI strip */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:16}}>
            <div className="fn-kpi fn-kpi-red" style={{padding:'12px 16px'}}>
              <div className="fn-kpi-label">Total Decliners</div>
              <div className="fn-kpi-val red" style={{fontSize:28}}>{RISK.decliners}</div>
              <div className="fn-kpi-sub">Keywords that lost rank or dropped off · Dec 02 → Dec 09</div>
            </div>
            <div className="fn-kpi fn-kpi-amber" style={{padding:'12px 16px'}}>
              <div className="fn-kpi-label">Not Ranking</div>
              <div className="fn-kpi-val amber" style={{fontSize:28}}>{RISK.notRanking}</div>
              <div className="fn-kpi-sub">Of 932 keywords · no position Dec 09</div>
            </div>
            <div className="fn-kpi fn-kpi-red" style={{padding:'12px 16px'}}>
              <div className="fn-kpi-label">Highest Vol at Risk</div>
              <div className="fn-kpi-val red" style={{fontSize:28}}>{fmtVol(RISK.topVol.vol)}</div>
              <div className="fn-kpi-sub">{RISK.topVol.keyword} — {RISK.topVol.cur==null?'Not Ranking':'#'+RISK.topVol.cur}</div>
            </div>
            <div className="fn-kpi fn-kpi-purple" style={{padding:'12px 16px'}}>
              <div className="fn-kpi-label">Most Affected Category</div>
              <div className="fn-kpi-val purple" style={{fontSize:18}}>{RISK.mostAffected.cat}</div>
              <div className="fn-kpi-sub">{RISK.mostAffected.declining} Declining · {RISK.mostAffected.notRanking} Not Ranking</div>
            </div>
          </div>

          <div className="fn-grid2" style={{marginBottom:16,alignItems:'flex-start'}}>
            {/* Top Declining Keywords */}
            <div className="fn-card">
              <div className="fn-card-head">
                <div className="fn-card-icon" style={{background:'rgba(217,48,37,.1)'}}>📉</div>
                <span className="fn-card-title">Top Declining Keywords — Dec 31 → Dec 09</span>
                <span className="fn-card-meta">Baseline to current rank · positions lost</span>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0'}}>
                {(()=>{
                  const TRD = Object.entries(CAT_KEYWORDS).flatMap(([c,l])=>l.map(k=>({keyword:k.keyword,category:c,vol_jan26:k.vol_jan26,baseline_rank:k.ranks[0] as number|null,current_rank:k.ranks[49] as number|null})))
                    .filter(k=>POS_CATS.includes(k.category)&&k.baseline_rank!=null&&k.current_rank!=null&&k.baseline_rank<=100&&k.current_rank<=100&&k.current_rank>k.baseline_rank)
                    .map(k=>({...k,delta_baseline:(k.current_rank as number)-(k.baseline_rank as number)}))
                    .sort((x,y)=>y.delta_baseline-x.delta_baseline||y.vol_jan26-x.vol_jan26)
                    .filter((k,i,arr)=>arr.findIndex(z=>z.keyword===k.keyword)===i)
                    .slice(0,15);
                  return TRD.map((d,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:10,gap:10}}>
                    <span style={{fontWeight:700,fontSize:13,color:'var(--text)',flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{d.keyword}</span>
                    <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
                      <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{width:92,textAlign:'center',boxSizing:'border-box',whiteSpace:'nowrap',padding:'3px 0'}}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                      <span style={{fontSize:11,fontFamily:"'DM Mono',monospace",fontWeight:600,color:'var(--text3)',width:48,textAlign:'center'}}>{fmtVol(d.vol_jan26)}</span>
                      <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:5,width:92}}>
                        <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace",fontWeight:600}}>#{d.baseline_rank}</span>
                        <span style={{fontSize:10,color:'var(--text4)'}}>→</span>
                        <span className={`fn-kw-rank ${rankBadgeClass(d.current_rank)}`}>{d.current_rank??101}</span>
                      </div>
                      <span style={{fontSize:12,fontWeight:800,color:'var(--red)',fontFamily:"'DM Mono',monospace",width:40,textAlign:'center'}}>{d.current_rank===null?'→101':`↓${Math.abs(d.delta_baseline)}`}</span>
                    </div>
                  </div>
                  ));
                })()}
              </div>
            </div>

            {/* Not Ranking + High-Priority Risks */}
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              <div className="fn-card">
                <div className="fn-card-head">
                  <div className="fn-card-icon" style={{background:'rgba(180,83,9,.1)'}}>🚫</div>
                  <span className="fn-card-title">Not Ranking on Dec 09</span>
                  <span className="fn-card-meta">Ranked Dec 31, 2025, now NR — top {Math.min(12,RISK.droppedCount)} by SV shown ({RISK.droppedCount} of {RISK.notRanking} NR total)</span>
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:8,padding:'4px 0'}}>
                  {RISK.droppedTop.map(r=>({keyword:r.keyword,category:r.category,vol:r.vol})).map((d,i)=>(

                    <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:10,gap:10}}>
                      <span style={{fontWeight:700,fontSize:13,color:'var(--text)',flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{d.keyword}</span>
                      <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
                        <span className={`fn-kw-cat fn-pill ${catClass(d.category)}`} style={{width:92,textAlign:'center',boxSizing:'border-box',whiteSpace:'nowrap',padding:'3px 0'}}>{d.category.replace('Top Opportunities','Top Opps')}</span>
                        <span style={{fontSize:11,fontFamily:"'DM Mono',monospace",fontWeight:600,color:'var(--text3)',width:48,textAlign:'center'}}>{fmtVol(d.vol)}</span>
                        <span className="fn-kw-rank fn-r-bad">101</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="fn-card">
                <div className="fn-card-head">
                  <div className="fn-card-icon" style={{background:'rgba(217,48,37,.1)'}}>🎯</div>
                  <span className="fn-card-title">Priority Risk Actions — Dec 09</span>
                </div>
                {(()=>{
                  type RiskKW = {kw:string;cat:string;sv:number;pos:string|null;funnel:'TOFU'|'MOFU'|'BOFU'};
                  const RISK_KWS: RiskKW[] = RISK.priority.map(r=>({kw:r.keyword,cat:r.category,sv:r.vol,pos:r.cur==null?null:String(r.cur),funnel:r.funnel}));
                  const FUNNEL_CFG = {
                    TOFU:{label:'TOFU',color:'#1A56DB',bg:'rgba(26,86,219,.07)',border:'rgba(26,86,219,.18)',hdr:'rgba(26,86,219,.1)'},
                    MOFU:{label:'MOFU',color:'#0E7490',bg:'rgba(6,182,212,.06)',border:'rgba(6,182,212,.18)',hdr:'rgba(6,182,212,.1)'},
                    BOFU:{label:'BOFU',color:'#7C3AED',bg:'rgba(124,58,237,.06)',border:'rgba(124,58,237,.18)',hdr:'rgba(124,58,237,.1)'},
                  };
                  const posColor = (pos:string|null) => {
                    if(!pos) return '#DC2626';
                    const n = parseInt(pos);
                    if(n===1) return '#059669';
                    if(n<=5)  return '#1A56DB';
                    if(n<=10) return '#B45309';
                    return '#DC2626';
                  };
                  return (
                    <div style={{display:'flex',flexDirection:'column',gap:0}}>
                      {/* Column headers */}
                      <div style={{display:'grid',gridTemplateColumns:'1fr 110px 80px 56px 60px',gap:8,
                        padding:'5px 10px 7px',borderBottom:'2px solid var(--border)',marginBottom:4}}>
                        {['Keyword','Category','SV','Funnel','Position'].map((h,i)=>(
                          <span key={i} style={{fontSize:8,fontWeight:800,color:'var(--text3)',
                            textTransform:'uppercase',letterSpacing:'.07em',
                            textAlign:i>=1?'center':'left'}}>{h}</span>
                        ))}
                      </div>
                      {(['TOFU','MOFU','BOFU'] as const).map(funnel=>{
                        const fc = FUNNEL_CFG[funnel];
                        const rows = RISK_KWS.filter(r=>r.funnel===funnel);
                        return (
                          <div key={funnel} style={{marginBottom:10}}>
                            {/* Funnel section header */}
                            <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 10px',
                              background:fc.hdr,borderRadius:'6px 6px 0 0',borderBottom:`1px solid ${fc.border}`}}>
                              <span style={{width:6,height:6,borderRadius:'50%',background:fc.color,flexShrink:0}}/>
                              <span style={{fontSize:9,fontWeight:800,color:fc.color,
                                fontFamily:"'DM Mono',monospace",letterSpacing:'.07em'}}>{fc.label}</span>
                              <span style={{fontSize:9,color:fc.color,opacity:.7,marginLeft:2}}>
                                {rows.length} keywords · sorted by SV
                              </span>
                            </div>
                            {/* Keyword rows */}
                            {rows.map((r,i)=>(
                              <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 110px 80px 56px 60px',
                                gap:8,padding:'8px 10px',alignItems:'center',
                                background:i%2===0?fc.bg:'transparent',
                                borderBottom:`1px solid ${fc.border}`,
                                borderRadius:i===rows.length-1?'0 0 6px 6px':0}}>
                                {/* Keyword */}
                                <span style={{fontSize:11,fontWeight:700,color:'var(--text)',
                                  overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.kw}</span>
                                {/* Category */}
                                <span style={{fontSize:9,fontWeight:700,padding:'2px 6px',borderRadius:4,
                                  background:catColor(r.cat)+'14',color:catColor(r.cat),
                                  fontFamily:"'DM Mono',monospace",overflow:'hidden',textOverflow:'ellipsis',
                                  whiteSpace:'nowrap',textAlign:'center'}}>
                                  {r.cat.replace('Top Opportunities','Top Opps').replace('AI Cybersecurity','AI Cyber').replace('Quantum Security','Quantum')}
                                </span>
                                {/* SV */}
                                <span style={{fontSize:11,fontWeight:700,color:'var(--text3)',
                                  fontFamily:"'DM Mono',monospace",textAlign:'center'}}>
                                  {r.sv>=1000?`${(r.sv/1000).toFixed(r.sv>=100000?0:1)}K`:r.sv}
                                </span>
                                {/* Funnel badge */}
                                <span style={{fontSize:9,fontWeight:800,color:fc.color,
                                  background:fc.hdr,padding:'2px 5px',borderRadius:4,
                                  fontFamily:"'DM Mono',monospace",textAlign:'center'}}>{funnel}</span>
                                {/* Position */}
                                <div style={{display:'flex',justifyContent:'center'}}>
                                  {r.pos ? (
                                    <span style={{fontSize:10,fontWeight:900,color:posColor(r.pos),
                                      background:posColor(r.pos)+'14',border:`1px solid ${posColor(r.pos)}30`,
                                      padding:'2px 6px',borderRadius:5,fontFamily:"'DM Mono',monospace",
                                      minWidth:28,textAlign:'center'}}>#{r.pos}</span>
                                  ) : (
                                    <span style={{fontSize:9,fontWeight:800,color:'#DC2626',
                                      background:'rgba(220,38,38,.08)',border:'1px solid rgba(220,38,38,.2)',
                                      padding:'2px 5px',borderRadius:5,fontFamily:"'DM Mono',monospace"}}>101</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

        </div>

        {/* old heatmap removed */}


        {/* ═══ EXPERT INSIGHTS — removed, see Top Risk tab ═══ */}
        <div style={{display:'none'}}>
          <div className="fn-grid2">
            <div>
              <div className="fn-insight-card fn-insight-green">
                <div className="fn-insight-label" style={{color:'var(--green)'}}>🏆 STRENGTH · NGFW Category Authority</div>
                <div className="fn-insight-title">Fortinet owns the NGFW SERP — categorically</div>
                <div className="fn-insight-text">
                  With <strong>105 of 141 NGFW keywords at Rank #1</strong> (74.5%), including permanent lock-ins like
                  <span className="fn-insight-metric">web application firewall</span>
                  <span className="fn-insight-metric">firewall rules</span>
                  <span className="fn-insight-metric">firewall configuration</span>
                  — these haven't budged from #1 for the entire 16-week period. The Cyberglossary is functioning as a true knowledge moat, not just content marketing.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-cyan">
                <div className="fn-insight-label" style={{color:'var(--cyan)'}}>🚀 BREAKTHROUGH · The VPN Capture of 2026</div>
                <div className="fn-insight-title">673K monthly searches — from Rank 41 to Rank #1</div>
                <div className="fn-insight-text">
                  <strong>"vpn"</strong> is the single highest-impact SEO win in this dataset. Starting at
                  <span className="fn-insight-metric" style={{color:'var(--red)'}}>Rank 41</span> in Dec 2025,
                  it climbed to <span className="fn-insight-metric" style={{color:'var(--green)'}}>Rank #1</span> by Apr 2026 — a <strong>40-position improvement in 16 weeks</strong>. At 673K monthly searches, capturing the #1 position for this keyword alone could represent hundreds of thousands of monthly organic sessions.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-purple">
                <div className="fn-insight-label" style={{color:'var(--purple)'}}>◈ INSIGHT · Zero Trust — Best Rank Consistency Score</div>
                <div className="fn-insight-title">Near-perfect stability at the lowest avg rank</div>
                <div className="fn-insight-text">
                  Zero Trust achieves <strong>Avg Rank 2.6</strong> across 20 keywords — the best of any category. Core terms like
                  <span className="fn-insight-metric">zero trust</span>
                  <span className="fn-insight-metric">ztna</span>
                  <span className="fn-insight-metric">zero trust architecture</span>
                  have been at Rank #1 for every single week tracked. The outlier is <strong>"zero trust security" (5.4K vol)</strong> oscillating between Rank 6–32 — the only crack in an otherwise perfect defensive wall.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-amber">
                <div className="fn-insight-label" style={{color:'var(--amber)'}}>⚠ RISK · Zero Day — Biggest Volume Gap</div>
                <div className="fn-insight-title">368K searches, stuck at Rank 25</div>
                <div className="fn-insight-text">
                  <strong>"zero day"</strong> has <span className="fn-insight-metric">368,000 monthly searches</span> — the second-highest volume in the entire dataset — yet Fortinet is at <strong>Rank 25</strong>, declining with a <span className="fn-insight-metric" style={{color:'var(--red)'}}>−9 delta</span>. This is the most costly unaddressed gap. Moving from Rank 25 to top 5 on this keyword alone could rival dozens of smaller wins combined.
                </div>
              </div>
            </div>
            <div>
              <div className="fn-insight-card fn-insight-blue">
                <div className="fn-insight-label" style={{color:'var(--blue)'}}>📊 PATTERN · SD-WAN's Volume Paradox</div>
                <div className="fn-insight-title">Highest keyword count, highest avg rank — a maintenance challenge</div>
                <div className="fn-insight-text">
                  SD-WAN tracks the most keywords (130) and holds <strong>96 at Rank #1</strong>, but the avg rank of <span className="fn-insight-metric">5.0</span> is the worst of any category. The tail keywords — especially commercial/comparison terms like
                  <span className="fn-insight-metric">best sd wan vendors</span>
                  <span className="fn-insight-metric">sd wan comparison</span>
                  — are dragging the average.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-red">
                <div className="fn-insight-label" style={{color:'var(--red)'}}>🔴 ALERT · SERP Volatility Cluster</div>
                <div className="fn-insight-title">4 high-volume terms showing dangerous instability</div>
                <div className="fn-insight-text">
                  Four keywords with 40K+ monthly volume show multi-position weekly swings:
                  <strong>"cybersecurity"</strong> (201K) ranges Rank 1–23 ·
                  <strong>"proxy"</strong> (201K) ranges Rank 1–20 ·
                  <strong>"malware"</strong> (40.5K) ranges Rank 1–26 ·
                  <strong>"phishing"</strong> (49.5K) ranges Rank 1–26.
                  Collectively these represent <strong>~493K monthly searches</strong> with no stable footing.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-green">
                <div className="fn-insight-label" style={{color:'var(--green)'}}>💡 OPPORTUNITY · Search Volume Surge</div>
                <div className="fn-insight-title">3 keywords where search demand outpaced rankings</div>
                <div className="fn-insight-text">
                  Volume has exploded since 2021:
                  <span className="fn-insight-metric" style={{color:'var(--green)'}}>vpn +3,618%</span>
                  <span className="fn-insight-metric" style={{color:'var(--green)'}}>cybersecurity +806%</span>
                  <span className="fn-insight-metric" style={{color:'var(--green)'}}>ztna +815%</span>
                  These represent secular demand trends. Fortinet is winning on ztna and vpn — but the surge in "cybersecurity" volume (now 201K) while rank still oscillates 1–23 means demand is outpacing content freshness.
                </div>
              </div>
              <div className="fn-insight-card fn-insight-purple">
                <div className="fn-insight-label" style={{color:'var(--purple)'}}>🎯 BOFU · Commercial Keyword Distribution</div>
                <div className="fn-insight-title">NGFW dominates BOFU with 43 product-intent keywords</div>
                <div className="fn-insight-text">
                  Across all 9 categories, <strong>86 BOFU keywords (15.9%)</strong> land on product or solution pages — signalling commercial intent. NGFW leads with <span className="fn-insight-metric" style={{color:'var(--green)'}}>43 BOFU</span> (pricing pages, product pages, solution landing pages). SD-WAN has <span className="fn-insight-metric" style={{color:'var(--amber)'}}>17 BOFU</span> (vendor comparison, solutions). NAC and Zero Trust have minimal BOFU (<span className="fn-insight-metric">3</span> and <span className="fn-insight-metric">1</span> respectively). Top Opportunities has <strong>0 BOFU</strong> — all 47 ranked keywords are informational cyberglossary content, representing a pipeline gap for direct commercial conversion.
                </div>
              </div>
              <div className="fn-insight-card" style={{background:'rgba(14,116,144,.04)',borderColor:'rgba(14,116,144,.18)'}}>
                <div className="fn-insight-label" style={{color:'var(--cyan)'}}>🎯 STRATEGY · Where to focus next 90 days</div>
                <div className="fn-insight-title">Top 3 highest-ROI ranking opportunities</div>
                <div className="fn-insight-text">
                  <strong>1. Zero Day (368K vol, Rank 25):</strong> A dedicated, deeply-linked pillar page could realistically move into top 5.<br/><br/>
                  <strong>2. IAM / Identity (33K, volatile Rank 8–20):</strong> Internal linking restructure from NAC pages could stabilize rank.<br/><br/>
                  <strong>3. "access control solutions" (1.9K, high intent):</strong> Despite massive volatility (Rank 9–70), this commercial intent term would drive direct pipeline — worth a dedicated landing page test.
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="fn-card fn-full" style={{marginTop:4}}>
            <div className="fn-card-head">
              <div className="fn-card-icon" style={{background:'rgba(10,122,85,.1)'}}>⏱</div>
              <span className="fn-card-title">SEO Performance Timeline — Key Milestones Dec 2025 → Apr 2026</span>
            </div>
            <div style={{padding:'6px 0'}}>
              {[
                {dot:{bg:'rgba(217,48,37,.08)',border:'rgba(217,48,37,.25)'},emoji:'📍',week:'WEEK 1 · Dec 31, 2025 — Baseline',text:<><strong>vpn</strong> starts at Rank 41 · <strong>NGFW</strong> begins with 103/141 at #1 · Zero Trust at 16/20 · Campaign baseline established across 419 keywords.</>},
                {dot:{bg:'rgba(26,86,219,.08)',border:'rgba(26,86,219,.25)'},emoji:'📈',week:'WEEKS 4-6 · Jan 21 – Feb 4 — VPN Surge Begins',text:<><strong>vpn</strong> climbs from Rank 33 → Rank 17. <strong>malware</strong> temporarily spikes to Rank 26 then recovers. NGFW maintains 95–103 keywords at #1.</>},
                {dot:{bg:'rgba(124,58,237,.08)',border:'rgba(124,58,237,.25)'},emoji:'⚡',week:'WEEKS 7-9 · Feb 11 – Feb 25 — SERP Flux Period',text:<>Highest volatility window: <strong>cybersecurity</strong> spikes to Rank 23 · <strong>iot</strong> drops to Rank 43 · <strong>phishing</strong> jumps to Rank 19. Industry-wide SERP reshuffle from possible algorithm update.</>},
                {dot:{bg:'rgba(10,122,85,.08)',border:'rgba(10,122,85,.25)'},emoji:'🏆',week:'WEEK 13 · Mar 25 — SD-WAN Peak',text:<>SD-WAN reaches its best week: <strong>96/130 keywords at Rank #1</strong> — highest SD-WAN count ever in this dataset. Sustained through Apr 8.</>},
                {dot:{bg:'rgba(10,122,85,.08)',border:'rgba(10,122,85,.3)'},emoji:'🎯',week:'WEEK 14-15 · Apr 1–8 — VPN Capture Complete',text:<><strong>vpn (673K)</strong> achieves Rank #1. <strong>cybersecurity (201K)</strong> hits Rank #1. <strong>NGFW</strong> reaches 105 keywords at #1 — best position of entire tracked period.</>},
                {dot:{bg:'rgba(26,86,219,.08)',border:'rgba(26,86,219,.3)'},emoji:'📊',week:'WEEK 16 · Apr 15, 2026 — Latest Update',text:<>New week data ingested from SEMrush. <strong>cybersecurity</strong> drops to Rank 23 (−22). <strong>saml</strong> improves to Rank #1 (+9). <strong>network firewalls</strong> holds Rank #1. Portfolio monitoring continues.</>}
              ].map((item,i)=>(
                <div key={i} className="fn-timeline-item">
                  <div className="fn-timeline-dot" style={{background:item.dot.bg,borderColor:item.dot.border}}>{item.emoji}</div>
                  <div className="fn-timeline-body">
                    <div className="fn-timeline-week">{item.week}</div>
                    <div className="fn-timeline-text">{item.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Expert Scorecard */}
          <div className="fn-card fn-full" style={{marginTop:14}}>
            <div className="fn-card-head">
              <div className="fn-card-icon" style={{background:'rgba(26,86,219,.1)'}}>◈</div>
              <span className="fn-card-title">Expert SEO Position Assessment — Category Scorecard</span>
            </div>
            <div style={{overflowX:'auto'}}>
            <table className="fn-data-table">
              <thead><tr>
                <th>Category</th><th>Total KWs</th><th>Rank #1</th><th>Coverage</th><th>Avg Rank</th>
                <th style={{color:'var(--blue)'}}>TOFU/MOFU</th>
                <th style={{color:'var(--purple)'}}>BOFU</th>
                <th style={{color:'var(--red)'}}>Not Ranking</th>
                <th>Improving</th><th>Declining</th><th>Balance</th><th>Assessment</th>
              </tr></thead>
              <tbody>
                {['NGFW','SD-WAN','NAC','Zero Trust','Top Opportunities','AI Cybersecurity','OT Security','Quantum Security','SASE','Cloud Security','SecOps'].map(cat=>{
                  const s = CAT_STATS[cat];
                  const st = scorecardStatuses[cat];
                  const net = s.improving - s.declining;
                  const tofuPct = Math.round(s.tofu_mofu / s.total * 100);
                  const bofuPct = Math.round(s.bofu / s.total * 100);
                  const nrPct   = Math.round(s.not_ranking / s.total * 100);
                  return (
                    <tr key={cat}>
                      <td style={{fontWeight:800,color:catColor(cat)}}>{cat}</td>
                      <td style={{fontFamily:"'DM Mono',monospace",fontWeight:600}}>{s.total}</td>
                      <td style={{color:'var(--green)',fontWeight:800,fontFamily:"'DM Mono',monospace"}}>{s.rank1}</td>
                      <td><span style={{background:s.pct>70?'rgba(10,122,85,.1)':s.pct>55?'rgba(180,83,9,.1)':'rgba(217,48,37,.1)',color:s.pct>70?'var(--green)':s.pct>55?'var(--amber)':'var(--red)',padding:'3px 10px',borderRadius:12,fontWeight:800,fontSize:11,fontFamily:"'DM Mono',monospace"}}>{s.pct}%</span></td>
                      <td style={{fontWeight:800,fontFamily:"'DM Mono',monospace"}}>{s.avg_rank}</td>
                      <td>
                        <span style={{display:'inline-flex',alignItems:'center',gap:5}}>
                          <span style={{fontWeight:800,fontFamily:"'DM Mono',monospace",color:'var(--blue)'}}>{s.tofu_mofu}</span>
                          <span style={{fontSize:9,color:'var(--text4)',fontFamily:"'DM Mono',monospace"}}>{tofuPct}%</span>
                        </span>
                      </td>
                      <td>
                        <span style={{display:'inline-flex',alignItems:'center',gap:5}}>
                          <span style={{fontWeight:800,fontFamily:"'DM Mono',monospace",color:'var(--purple)'}}>{s.bofu}</span>
                          <span style={{fontSize:9,color:'var(--text4)',fontFamily:"'DM Mono',monospace"}}>{bofuPct}%</span>
                        </span>
                      </td>
                      <td>
                        <span style={{display:'inline-flex',alignItems:'center',gap:5}}>
                          <span style={{fontWeight:800,fontFamily:"'DM Mono',monospace",color:s.not_ranking>0?'var(--red)':'var(--text4)'}}>{s.not_ranking}</span>
                          {s.not_ranking>0 && <span style={{fontSize:9,color:'var(--text4)',fontFamily:"'DM Mono',monospace"}}>{nrPct}%</span>}
                        </span>
                      </td>
                      <td style={{color:'var(--green)',fontWeight:800,fontFamily:"'DM Mono',monospace"}}>▲{s.improving}</td>
                      <td style={{color:'var(--red)',fontWeight:800,fontFamily:"'DM Mono',monospace"}}>▼{s.declining}</td>
                      <td style={{fontWeight:800,fontFamily:"'DM Mono',monospace",color:net>=0?'var(--green)':'var(--red)'}}>{net>=0?'+':''}{net}</td>
                      <td><span style={{background:'rgba(0,0,0,.05)',color:st.color,padding:'4px 12px',borderRadius:12,fontSize:11,fontWeight:800}}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>

          {/* Funnel Breakdown Chart */}
          <div className="fn-card fn-full" style={{marginTop:14}}>
            <div className="fn-card-head">
              <div className="fn-card-icon" style={{background:'rgba(26,86,219,.08)'}}>◈</div>
              <span className="fn-card-title">Keyword Funnel Distribution — TOFU/MOFU vs BOFU vs Not Ranking by Category</span>
              <span className="fn-card-meta">Source: Latest Top Rank URL classification · Dec 09, 2026</span>
            </div>
            <div className="fn-chart-wrap" style={{height:220}}><canvas id="funnelChart"></canvas></div>
            <div style={{display:'flex',gap:16,flexWrap:'wrap',marginTop:12,paddingTop:10,borderTop:'1.5px solid var(--border)'}}>
              {[
                {label:'TOFU/MOFU',color:'#1A56DB',desc:'Informational / Cyberglossary URLs — Awareness & Education'},
                {label:'BOFU',color:'#7C3AED',desc:'Product / Solution URLs — Commercial Intent'},
                {label:'Not Ranking',color:'#D93025',desc:'No position Dec 09, 2026 — Dropped off SERP'},
              ].map((item,i)=>(
                <div key={i} style={{display:'flex',alignItems:'center',gap:6}}>
                  <div style={{width:10,height:10,borderRadius:3,background:item.color,flexShrink:0}}></div>
                  <span style={{fontSize:10,fontWeight:700,color:'var(--text2)',fontFamily:"'DM Mono',monospace"}}>{item.label}</span>
                  <span style={{fontSize:10,color:'var(--text3)'}}>— {item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>


        {/* ═══ TRAFFIC OVERVIEW ═══ */}
        <div className={`fn-tab-panel${activeTab==='traffic'?' active':''}`}>
          <TabHead eyebrow="01 — TRAFFIC OVERVIEW" title="Traffic Overview" sub="Organic search and site traffic from GSC and GA" accent="#0A7A55" onHome={()=>handleTabSwitch('home')} />
          <KeyInsights items={trafficInsights} />

          {/* ── Executive Summary Banner ── */}
          <div style={{background:'linear-gradient(135deg,#0F172A 0%,#1E293B 100%)',borderRadius:12,padding:'20px 24px',marginBottom:20,display:'flex',alignItems:'flex-start',gap:24,flexWrap:'wrap'}}>
            <div style={{flex:'1 1 300px'}}>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <span style={{fontSize:11,fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase',color:'#94A3B8'}}>Traffic Performance Report</span>
                <span style={{background:'rgba(26,86,219,.35)',color:'#93C5FD',fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:20,border:'1px solid rgba(147,197,253,.3)'}}>Week of Dec 09, 2026</span>
              </div>
              <div style={{fontSize:22,fontWeight:800,color:'#F8FAFC',lineHeight:1.2,marginBottom:6}}>Organic Traffic</div>
            </div>
            <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
              {[
                {src:'GSC',label:'Google Search Console',color:'#10B981',bg:'rgba(16,185,129,.15)',border:'rgba(16,185,129,.3)',desc:'Search impressions & clicks'},
                {src:'GA',label:'Google Analytics',color:'#60A5FA',bg:'rgba(96,165,250,.15)',border:'rgba(96,165,250,.3)',desc:'Sessions, channels & pages'},
              ].map(s=>(
                <div key={s.src} style={{background:s.bg,border:`1px solid ${s.border}`,borderRadius:10,padding:'10px 16px',minWidth:170}}>
                  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
                    <span style={{background:s.color,color:'#fff',fontSize:9,fontWeight:800,padding:'2px 6px',borderRadius:4,letterSpacing:'.06em'}}>{s.src}</span>
                    <span style={{fontSize:11,fontWeight:700,color:s.color}}>{s.label}</span>
                  </div>
                  <div style={{fontSize:10,color:'#94A3B8'}}>{s.desc}</div>
                  <div style={{fontSize:9,color:'#64748B',marginTop:2}}>Scope: WW · Sun–Sat</div>
                </div>
              ))}
            </div>
          </div>

          {/* ══ Traffic Metrics — separate GSC and GA blocks ══ */}
          {([
            {src:'GSC',color:'#047857',title:'Complete Traffic Metrics — GSC (Google Search Console)',sub:'All Organic · Branded · Non-Branded · Worldwide · Dec 31, 2025 → Dec 09, 2026',badge:'GSC · Search Console'},
            {src:'GA',color:'#1D4ED8',title:'Complete Traffic Metrics — GA (Google Analytics)',sub:'Pages and Channels · Worldwide · Dec 31, 2025 → Dec 09, 2026',badge:'GA · Analytics'},
          ] as const).map(blk=>(
          <div key={blk.src}>
          <div style={{background:'#fff',border:`2px solid ${blk.color}`,borderRadius:14,overflow:'hidden',boxShadow:'0 4px 16px rgba(15,23,42,.08)',marginBottom:20}}>
            <div style={{padding:'16px 22px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap',background:blk.color}}>
              <div>
                <div style={{fontSize:16,fontWeight:800,color:'#fff',letterSpacing:'-.01em'}}>{blk.title}</div>
                <div style={{fontSize:11,color:'rgba(255,255,255,.85)',marginTop:2,fontWeight:600}}>{blk.sub}</div>
              </div>
              <span style={{background:'#fff',color:blk.color,fontSize:11,fontWeight:800,padding:'5px 12px',borderRadius:6,letterSpacing:'.04em'}}>{blk.badge}</span>
            </div>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:'#F8FAFC',borderBottom:'2px solid #E2E8F0'}}>
                    <th style={{textAlign:'center',padding:'9px 10px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',width:46}}>Source</th>
                    <th style={{textAlign:'left',padding:'9px 14px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',minWidth:180}}>Category</th>
                    <th style={{textAlign:'right',padding:'9px 12px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Baseline<br/><span style={{fontWeight:500,fontSize:8}}>Dec 31</span></th>
                    <th style={{textAlign:'right',padding:'9px 12px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Dec 02<br/><span style={{fontWeight:500,fontSize:8}}>Prev Week</span></th>
                    <th style={{textAlign:'right',padding:'9px 12px',fontSize:9,fontWeight:700,color:'#1A56DB',letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap'}}>Dec 09<br/><span style={{fontWeight:500,fontSize:8}}>Latest</span></th>
                    <th style={{textAlign:'center',padding:'9px 12px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap'}}>WoW Δ<br/><span style={{fontWeight:500,fontSize:8}}>Dec 02 → Dec 09</span></th>
                    <th style={{textAlign:'center',padding:'9px 14px',fontSize:9,fontWeight:700,color:'#64748B',letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap'}}>50-Wk Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {([
                    {src:'GSC',srcColor:'#10B981',srcBg:'rgba(16,185,129,.1)',label:'All Organic Traffic',key:'allOrganic',group:'Search'},
                    {src:'GSC',srcColor:'#10B981',srcBg:'rgba(16,185,129,.1)',label:'Branded Traffic',key:'branded',group:''},
                    {src:'GSC',srcColor:'#10B981',srcBg:'rgba(16,185,129,.1)',label:'Non-Branded Traffic',key:'nonBranded',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/cyberglossary',key:'cyberglossary',group:'Pages'},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/products',key:'products',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/home page',key:'homePage',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/blog',key:'blog',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/solutions',key:'solutions',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/about-us',key:'aboutUs',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'/articles',key:'articles',group:''},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'Direct (All)',key:'directGA',group:'Channels'},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'Direct (Valid — excl. email/live-chat/Nexus)',key:'directValid',group:'Channels'},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'Direct (Valid — excl. Downloads)',key:'directDownloads',group:'Channels'},
                    {src:'GA',srcColor:'#3B82F6',srcBg:'rgba(59,130,246,.1)',label:'Referrals',key:'referrals',group:''},
                  ] as const).filter(r=>r.src===blk.src).map((row,i)=>{
                    const data = TRAFFIC_DATA[row.key];
                    const base = data[0], prev = data[48], cur = data[49];
                    const wow = TRAFFIC_WOW[row.key];
                    const pos = wow.pct >= 0;
                    const fmt = (v:number)=>v>=1000?(v>=100000?(v/1000).toFixed(0)+'K':(v/1000).toFixed(1)+'K'):v.toString();
                    const W=110,H=22;
                    const mn=Math.min(...data),mx=Math.max(...data);
                    const pts=data.map((v,idx)=>{const x=(idx/(data.length-1))*(W-2)+1;const y=mx===mn?H/2:((1-(v-mn)/(mx-mn))*(H-4))+2;return `${x.toFixed(1)},${y.toFixed(1)}`;}).join(' ');
                    const sparkCol = '#1E293B';
                    const endX = ((data.length-1)/(data.length-1))*(W-2)+1;
                    const endY = mx===mn?H/2:((1-(cur-mn)/(mx-mn))*(H-4))+2;
                    const isGroupStart = row.group !== '';
                    return (
                      <tr key={row.key} style={{borderBottom:'1px solid #F1F5F9',background:isGroupStart?'#F8FAFC':i%2===0?'#fff':'#FAFBFC'}}>
                        <td style={{padding:'8px 10px',textAlign:'center'}}>
                          <span style={{background:row.srcBg,color:row.srcColor,fontSize:8,fontWeight:800,padding:'2px 6px',borderRadius:4,letterSpacing:'.05em',display:'inline-block'}}>{row.src}</span>
                        </td>
                        <td style={{padding:'8px 14px',fontWeight:700,color:'#0F172A',fontSize:12}}>
                          {row.group && <span style={{display:'inline-block',fontSize:8,fontWeight:700,color:'#94A3B8',textTransform:'uppercase',letterSpacing:'.06em',marginRight:7,background:'#F1F5F9',padding:'1px 5px',borderRadius:3}}>{row.group}</span>}
                          {row.label}
                        </td>
                        <td style={{padding:'8px 12px',textAlign:'right',fontFamily:"'DM Mono',monospace",fontSize:11,color:'#94A3B8',fontWeight:600}}>{fmt(base)}</td>
                        <td style={{padding:'8px 12px',textAlign:'right',fontFamily:"'DM Mono',monospace",fontSize:11,color:'#64748B',fontWeight:600}}>{fmt(prev)}</td>
                        <td style={{padding:'8px 12px',textAlign:'right',fontFamily:"'DM Mono',monospace",fontSize:13,fontWeight:800,color:'#0F172A',borderLeft:'2px solid rgba(26,86,219,.15)',borderRight:'2px solid rgba(26,86,219,.15)'}}>{fmt(cur)}</td>
                        <td style={{padding:'8px 12px',textAlign:'center'}}>
                          <div style={{display:'inline-flex',flexDirection:'column',alignItems:'center',gap:1,background:pos?'rgba(5,150,105,.06)':'rgba(220,38,38,.06)',padding:'3px 8px',borderRadius:6}}>
                            <span style={{fontSize:11,fontWeight:800,fontFamily:"'DM Mono',monospace",color:pos?'#059669':'#DC2626'}}>{pos?'▲':'▼'} {Math.abs(wow.pct).toFixed(2)}%</span>
                            <span style={{fontSize:8,color:'#94A3B8',fontFamily:"'DM Mono',monospace"}}>{pos?'+':''}{wow.abs.toLocaleString()}</span>
                          </div>
                        </td>
                        <td style={{padding:'6px 14px',textAlign:'center'}}>
                          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
                            <polyline points={pts} fill="none" stroke={sparkCol} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                            <circle cx={endX} cy={endY} r="2.5" fill={sparkCol}/>
                          </svg>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {GL_SECTIONS.filter(x=>x.grp===blk.src&&!x.intlFor).map((x,i)=>{
            const intl = GL_SECTIONS.find(y=>y.intlFor===x.title);
            return <GlCard key={blk.src+i} s={x} extra={intl} />;
          })}
          </div>
          ))}

          {/* ══ SECTION 1: GSC — Search Performance ══ */}
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <span style={{background:'#10B981',color:'#fff',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:5,letterSpacing:'.08em',flexShrink:0}}>GSC</span>
            <span style={{fontSize:13,fontWeight:800,color:'#0F172A',letterSpacing:'-.01em'}}>Google Search Console — Organic Search Traffic</span>
            <div style={{flex:1,height:1,background:'#E2E8F0'}}></div>
            <span style={{fontSize:10,color:'#94A3B8',fontWeight:500}}>Worldwide · Dec 02 → Dec 09, 2026</span>
          </div>

          {/* GSC KPI Cards */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14,marginBottom:16}}>
            {([
              {label:'All Organic Traffic',key:'allOrganic',desc:'Total organic search sessions',icon:'🔍'},
              {label:'Branded Traffic',key:'branded',desc:'Sessions from brand-name queries',icon:'🏷'},
              {label:'Non-Branded Traffic',key:'nonBranded',desc:'Sessions from generic keywords',icon:'🌐'},
            ] as const).map(item=>{
              const data = TRAFFIC_DATA[item.key];
              const cur = data[49], prev = data[48], base = data[0];
              const wow = TRAFFIC_WOW[item.key];
              const pos = wow.pct >= 0;
              const vsBase = cur - base;
              const vsBasePct = ((vsBase / base) * 100).toFixed(1);
              const fmt = (v:number)=>v>=1000?(v>=100000?(v/1000).toFixed(0)+'K':(v/1000).toFixed(1)+'K'):v.toLocaleString();
              const W=80,H=20;
              const mn=Math.min(...data),mx=Math.max(...data);
              const pts=data.map((v,i)=>{const x=(i/(data.length-1))*(W-2)+1;const y=mx===mn?H/2:((1-(v-mn)/(mx-mn))*(H-4))+2;return `${x.toFixed(1)},${y.toFixed(1)}`;}).join(' ');
              return (
                <div key={item.key} style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',boxShadow:'0 1px 4px rgba(0,0,0,.04)',position:'relative',overflow:'hidden'}}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#10B981,#059669)'}}></div>
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:6}}>
                    <div>
                      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:3}}>
                        <span style={{background:'rgba(16,185,129,.12)',color:'#065F46',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GSC</span>
                        <span style={{fontSize:10,fontWeight:700,color:'#64748B',textTransform:'uppercase',letterSpacing:'.05em'}}>{item.icon} {item.label}</span>
                      </div>
                      <div style={{fontSize:28,fontWeight:900,color:'#0F172A',fontFamily:"'DM Mono',monospace",lineHeight:1}}>{fmt(cur)}</div>
                    </div>
                    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{marginTop:4,opacity:.8}}>
                      <polyline points={pts} fill="none" stroke={pos?'#10B981':'#D93025'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div style={{fontSize:10,color:'#64748B',marginBottom:8}}>{item.desc}</div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',borderTop:'1px solid #F1F5F9',paddingTop:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:5}}>
                      <span style={{fontSize:12,fontWeight:800,fontFamily:"'DM Mono',monospace",color:pos?'#059669':'#DC2626',background:pos?'rgba(5,150,105,.08)':'rgba(220,38,38,.08)',padding:'2px 7px',borderRadius:5}}>
                        {pos?'▲':'▼'} {Math.abs(wow.pct).toFixed(2)}%
                      </span>
                      <span style={{fontSize:9,color:'#94A3B8',fontFamily:"'DM Mono',monospace"}}>{pos?'+':''}{wow.abs.toLocaleString()} vs Dec 02</span>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:9,color:'#94A3B8'}}>vs Dec 31 baseline</div>
                      <div style={{fontSize:10,fontWeight:700,fontFamily:"'DM Mono',monospace",color:vsBase>=0?'#059669':'#DC2626'}}>{vsBase>=0?'+':''}{vsBasePct}%</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* GSC Trend Chart */}
          <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',marginBottom:20,boxShadow:'0 1px 4px rgba(0,0,0,.04)'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
              <div>
                <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:2}}>
                  <span style={{background:'rgba(16,185,129,.12)',color:'#065F46',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GSC</span>
                  <span style={{fontSize:12,fontWeight:700,color:'#0F172A'}}>Search Traffic — 50-Week Trend</span>
                </div>
                <div style={{fontSize:10,color:'#94A3B8'}}>All Organic · Branded · Non-Branded · Dec 31, 2025 → Dec 09, 2026</div>
              </div>
              <div style={{display:'flex',gap:6}}>
                {[{c:'#1A56DB',l:'All Organic'},{c:'#7C3AED',l:'Branded',d:true},{c:'#0A7A55',l:'Non-Branded'}].map(s=>(
                  <div key={s.l} style={{display:'flex',alignItems:'center',gap:4}}>
                    <svg width={16} height={8}><line x1="0" y1="4" x2="16" y2="4" stroke={s.c} strokeWidth={s.d?0:2} strokeDasharray={s.d?'3,2':undefined}/>{s.d&&<><line x1="0" y1="4" x2="5" y2="4" stroke={s.c} strokeWidth={2}/><line x1="9" y1="4" x2="16" y2="4" stroke={s.c} strokeWidth={2}/></>}</svg>
                    <span style={{fontSize:9,color:'#64748B',fontWeight:600}}>{s.l}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{height:230}}>
              <canvas id="trafficOrgChart"></canvas>
            </div>
          </div>

          {/* ══ SECTION 2: GA — Page Performance ══ */}
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <span style={{background:'#3B82F6',color:'#fff',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:5,letterSpacing:'.08em',flexShrink:0}}>GA</span>
            <span style={{fontSize:13,fontWeight:800,color:'#0F172A',letterSpacing:'-.01em'}}>Google Analytics — Page-Level Traffic</span>
            <div style={{flex:1,height:1,background:'#E2E8F0'}}></div>
            <span style={{fontSize:10,color:'#94A3B8',fontWeight:500}}>Worldwide · Dec 02 → Dec 09, 2026</span>
          </div>

          {/* GA Page KPI grid — cur=data[49]=Nov25, prev=data[48]=Nov18 */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:16}}>
            {([
              {label:'/cyberglossary',key:'cyberglossary',color:'#D93025',bg:'rgba(217,48,37,.08)',icon:'📚'},
              {label:'/products',key:'products',color:'#B45309',bg:'rgba(180,83,9,.08)',icon:'📦'},
              {label:'/home page',key:'homePage',color:'#0E7490',bg:'rgba(14,116,144,.08)',icon:'🏠'},
              {label:'/blog',key:'blog',color:'#059669',bg:'rgba(5,150,105,.08)',icon:'✍'},
              {label:'/solutions',key:'solutions',color:'#7C3AED',bg:'rgba(124,58,237,.08)',icon:'💡'},
              {label:'/about-us',key:'aboutUs',color:'#EC4899',bg:'rgba(236,72,153,.08)',icon:'🏢'},
              {label:'/articles',key:'articles',color:'#64748B',bg:'rgba(100,116,139,.08)',icon:'📄'},
            ] as const).map(item=>{
              const data = TRAFFIC_DATA[item.key];
              const cur = data[49], prev = data[48];
              const wow = TRAFFIC_WOW[item.key];
              const pos = wow.pct >= 0;
              const fmt = (v:number)=>v>=1000?(v>=10000?(v/1000).toFixed(0)+'K':(v/1000).toFixed(1)+'K'):v.toLocaleString();
              return (
                <div key={item.key} style={{background:'#fff',border:`1px solid ${item.color}33`,borderRadius:10,padding:'12px 14px',boxShadow:'0 1px 3px rgba(0,0,0,.03)'}}>
                  <div style={{display:'flex',alignItems:'center',gap:5,marginBottom:5}}>
                    <span style={{background:'rgba(59,130,246,.1)',color:'#1D4ED8',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GA</span>
                    <span style={{fontSize:9,fontWeight:700,color:'#64748B'}}>{item.icon} {item.label}</span>
                  </div>
                  <div style={{fontSize:22,fontWeight:900,fontFamily:"'DM Mono',monospace",color:'#0F172A',lineHeight:1,marginBottom:4}}>{fmt(cur)}</div>
                  <div style={{fontSize:9,color:'#94A3B8',marginBottom:5}}>prev: {fmt(prev)}</div>
                  <div style={{display:'flex',alignItems:'center',gap:4}}>
                    <span style={{fontSize:11,fontWeight:800,fontFamily:"'DM Mono',monospace",color:pos?'#059669':'#DC2626'}}>{pos?'▲':'▼'}{Math.abs(wow.pct).toFixed(2)}%</span>
                    <span style={{fontSize:9,color:'#94A3B8'}}>{pos?'+':''}{wow.abs.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* GA Charts Row — Page trend + Page bar */}
          <div style={{display:'grid',gridTemplateColumns:'1.4fr 1fr',gap:14,marginBottom:20}}>
            <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',boxShadow:'0 1px 4px rgba(0,0,0,.04)'}}>
              <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:2}}>
                <span style={{background:'rgba(59,130,246,.1)',color:'#1D4ED8',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GA</span>
                <span style={{fontSize:12,fontWeight:700,color:'#0F172A'}}>50-Week Page Traffic Trend</span>
              </div>
              <div style={{fontSize:10,color:'#94A3B8',marginBottom:10}}>Key URL traffic by week · Dec 31 → Dec 09</div>
              <div style={{height:210}}>
                <canvas id="trafficPageChart"></canvas>
              </div>
            </div>
            <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',boxShadow:'0 1px 4px rgba(0,0,0,.04)'}}>
              <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:2}}>
                <span style={{background:'rgba(59,130,246,.1)',color:'#1D4ED8',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GA</span>
                <span style={{fontSize:12,fontWeight:700,color:'#0F172A'}}>Page Sessions — Dec 02 vs Dec 09</span>
              </div>
              <div style={{fontSize:10,color:'#94A3B8',marginBottom:10}}>WoW comparison by page</div>
              <div style={{height:210}}>
                <canvas id="trafficPageBarChart"></canvas>
              </div>
            </div>
          </div>

          {/* ══ SECTION 3: GA — Direct Traffic ══ */}
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <span style={{background:'#3B82F6',color:'#fff',fontSize:9,fontWeight:800,padding:'3px 8px',borderRadius:5,letterSpacing:'.08em',flexShrink:0}}>GA</span>
            <span style={{fontSize:13,fontWeight:800,color:'#0F172A',letterSpacing:'-.01em'}}>Google Analytics — Direct Traffic</span>
            <div style={{flex:1,height:1,background:'#E2E8F0'}}></div>
            <span style={{fontSize:10,color:'#94A3B8',fontWeight:500}}>All Direct · Validated (excl. email / live-chat / Nexus) · excl. Downloads</span>
          </div>

          {/* Direct KPI Cards */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14,marginBottom:14}}>
            {([
              {
                key:'directGA',
                label:'Direct (All)',
                note:'All direct sessions incl. email, live chat & Nexus device',
                icon:'⚡',
                color:'#7C3AED',
                accentBg:'linear-gradient(90deg,#7C3AED,#6D28D9)',
              },
              {
                key:'directValid',
                label:'Direct (Valid)',
                note:'Excl. email, live-chat page & Device — Nexus',
                icon:'✅',
                color:'#F59E0B',
                accentBg:'linear-gradient(90deg,#F59E0B,#D97706)',
              },
              {
                key:'directDownloads',
                label:'Direct (Valid — excl. Downloads)',
                note:'Further excl. /downloads traffic for cleanest direct intent signal',
                icon:'📥',
                color:'#0E7490',
                accentBg:'linear-gradient(90deg,#0E7490,#0891B2)',
              },
            ] as const).map(item=>{
              const data = TRAFFIC_DATA[item.key];
              const cur = data[49], prev = data[48], base = data[0];
              const wow = TRAFFIC_WOW[item.key];
              const pos = wow.pct >= 0;
              const fmt = (v:number)=>v>=1000?(v>=100000?(v/1000).toFixed(0)+'K':(v/1000).toFixed(1)+'K'):v.toLocaleString();
              const vsBase = ((cur-base)/base*100);
              // sparkline
              const W=88,H=22;
              const mn=Math.min(...data),mx=Math.max(...data);
              const pts=data.map((v,i)=>{const x=(i/(data.length-1))*(W-2)+1;const y=mx===mn?H/2:((1-(v-mn)/(mx-mn))*(H-4))+2;return `${x.toFixed(1)},${y.toFixed(1)}`;}).join(' ');
              return (
                <div key={item.key} style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'18px 22px',boxShadow:'0 1px 4px rgba(0,0,0,.04)',position:'relative',overflow:'hidden'}}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:item.accentBg}}></div>
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:8}}>
                    <div>
                      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
                        <span style={{background:'rgba(59,130,246,.1)',color:'#1D4ED8',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GA</span>
                        <span style={{fontSize:10,fontWeight:700,color:'#64748B',textTransform:'uppercase',letterSpacing:'.05em'}}>{item.icon} {item.label}</span>
                      </div>
                      <div style={{fontSize:32,fontWeight:900,fontFamily:"'DM Mono',monospace",color:'#0F172A',lineHeight:1}}>{fmt(cur)}</div>
                      <div style={{fontSize:10,color:'#94A3B8',marginTop:4,maxWidth:260}}>{item.note}</div>
                    </div>
                    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{marginTop:6,opacity:.85}}>
                      <polyline points={pts} fill="none" stroke={pos?item.color:'#DC2626'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,borderTop:'1px solid #F1F5F9',paddingTop:12}}>
                    <div>
                      <div style={{fontSize:9,color:'#94A3B8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:2}}>Prev Week (Dec 02)</div>
                      <div style={{fontSize:14,fontWeight:800,fontFamily:"'DM Mono',monospace",color:'#64748B'}}>{fmt(prev)}</div>
                    </div>
                    <div>
                      <div style={{fontSize:9,color:'#94A3B8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:2}}>WoW Change</div>
                      <div style={{display:'flex',alignItems:'center',gap:4}}>
                        <span style={{fontSize:14,fontWeight:800,fontFamily:"'DM Mono',monospace",color:pos?'#059669':'#DC2626'}}>{pos?'▲':'▼'}{Math.abs(wow.pct).toFixed(2)}%</span>
                      </div>
                      <div style={{fontSize:9,color:'#94A3B8',fontFamily:"'DM Mono',monospace"}}>{pos?'+':''}{wow.abs.toLocaleString()} sessions</div>
                    </div>
                    <div>
                      <div style={{fontSize:9,color:'#94A3B8',textTransform:'uppercase',letterSpacing:'.05em',marginBottom:2}}>vs Dec 31 Baseline</div>
                      <div style={{fontSize:14,fontWeight:800,fontFamily:"'DM Mono',monospace",color:vsBase>=0?'#059669':'#DC2626'}}>{vsBase>=0?'+':''}{vsBase.toFixed(1)}%</div>
                      <div style={{fontSize:9,color:'#94A3B8',fontFamily:"'DM Mono',monospace"}}>baseline: {fmt(base)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Direct Delta Insight */}
          {(()=>{
            const allCur   = TRAFFIC_DATA.directGA[49];
            const validCur = TRAFFIC_DATA.directValid[49];
            const dlCur    = TRAFFIC_DATA.directDownloads[49];
            const noiseL1  = allCur - validCur;
            const noiseL1Pct = ((noiseL1/allCur)*100).toFixed(1);
            const noiseL2  = validCur - dlCur;
            const noiseL2Pct = ((noiseL2/allCur)*100).toFixed(1);
            const totalNoisePct = (((allCur-dlCur)/allCur)*100).toFixed(1);
            return (
              <div style={{background:'linear-gradient(135deg,#FEF3C7,#FDE68A)',border:'1px solid #FCD34D',borderRadius:10,padding:'12px 18px',marginBottom:14,display:'flex',alignItems:'center',gap:14}}>
                <span style={{fontSize:22,flexShrink:0}}>📊</span>
                <div style={{flex:1}}>
                  <div style={{fontSize:11,fontWeight:800,color:'#92400E',marginBottom:4}}>Direct Traffic Noise Filter — Dec 09, 2026</div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}>
                    <div style={{fontSize:10,color:'#78350F',lineHeight:1.5}}>
                      <div style={{fontWeight:800,marginBottom:1}}>Layer 1 — Email / Live-Chat / Nexus</div>
                      <strong>{noiseL1.toLocaleString()} sessions ({noiseL1Pct}%)</strong> filtered → Valid: <strong>{validCur.toLocaleString()}</strong>
                    </div>
                    <div style={{fontSize:10,color:'#78350F',lineHeight:1.5}}>
                      <div style={{fontWeight:800,marginBottom:1}}>Layer 2 — /downloads traffic</div>
                      <strong>{noiseL2.toLocaleString()} additional sessions ({noiseL2Pct}%)</strong> filtered → Clean: <strong>{dlCur.toLocaleString()}</strong>
                    </div>
                    <div style={{fontSize:10,color:'#78350F',lineHeight:1.5,background:'rgba(146,64,14,.08)',borderRadius:6,padding:'6px 10px'}}>
                      <div style={{fontWeight:800,marginBottom:1}}>Total Noise Removed</div>
                      <strong>{(allCur-dlCur).toLocaleString()} sessions ({totalNoisePct}%)</strong> of raw Direct are noise. Cleanest signal: <strong>{dlCur.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Direct Trendline Chart */}
          <div style={{background:'#fff',border:'1px solid #E2E8F0',borderRadius:12,padding:'16px 20px',marginBottom:20,boxShadow:'0 1px 4px rgba(0,0,0,.04)'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
              <div>
                <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:2}}>
                  <span style={{background:'rgba(59,130,246,.1)',color:'#1D4ED8',fontSize:8,fontWeight:800,padding:'1px 5px',borderRadius:3,letterSpacing:'.06em'}}>GA</span>
                  <span style={{fontSize:12,fontWeight:700,color:'#0F172A'}}>Direct Traffic — 50-Week Trendline</span>
                </div>
                <div style={{fontSize:10,color:'#94A3B8'}}>All Direct vs Validated Direct · Dec 31, 2025 → Dec 09, 2026</div>
              </div>
              <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
                <div style={{display:'flex',alignItems:'center',gap:5}}>
                  <div style={{width:20,height:3,background:'#7C3AED',borderRadius:2}}></div>
                  <span style={{fontSize:9,fontWeight:600,color:'#64748B'}}>Direct (All)</span>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:5}}>
                  <svg width={20} height={6}><line x1="0" y1="3" x2="5" y2="3" stroke="#F59E0B" strokeWidth={2}/><line x1="8" y1="3" x2="13" y2="3" stroke="#F59E0B" strokeWidth={2}/><line x1="16" y1="3" x2="20" y2="3" stroke="#F59E0B" strokeWidth={2}/></svg>
                  <span style={{fontSize:9,fontWeight:600,color:'#64748B'}}>Direct (Valid — excl. Nexus/email)</span>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:5}}>
                  <svg width={20} height={6}><line x1="0" y1="3" x2="3" y2="3" stroke="#0E7490" strokeWidth={2}/><line x1="6" y1="3" x2="9" y2="3" stroke="#0E7490" strokeWidth={2}/><line x1="12" y1="3" x2="15" y2="3" stroke="#0E7490" strokeWidth={2}/><line x1="18" y1="3" x2="20" y2="3" stroke="#0E7490" strokeWidth={2}/></svg>
                  <span style={{fontSize:9,fontWeight:600,color:'#64748B'}}>Direct (Valid — excl. Downloads)</span>
                </div>
              </div>
            </div>
            <div style={{height:240}}>
              <canvas id="trafficDirectChart"></canvas>
            </div>
          </div>



        </div>


      </div>

      {/* ── Rank 11–100 Modal ── */}
      {modal1100 && (
        <div onClick={()=>setModal1100(false)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:9000,display:'flex',alignItems:'center',justifyContent:'center',padding:24}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'var(--surface)',borderRadius:12,width:'100%',maxWidth:780,maxHeight:'82vh',display:'flex',flexDirection:'column',boxShadow:'0 24px 64px rgba(0,0,0,0.35)',border:'1px solid var(--border)'}}>
            {/* header */}
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 20px',borderBottom:'1px solid var(--border)',flexShrink:0}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <span style={{fontSize:15,fontWeight:700,color:'var(--text1)',fontFamily:"'Inter',sans-serif"}}>Rank 11–100 Keywords</span>
                <span style={{background:'#F97316',color:'#fff',fontSize:11,fontWeight:700,borderRadius:20,padding:'2px 10px',fontFamily:"'DM Mono',monospace"}}>{RANK_11_100.length} Keywords</span>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:14}}>
                <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Source: Semrush · 11 Category With AIO Data.csv</span>
                <button onClick={()=>setModal1100(false)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--text2)',fontSize:18,lineHeight:1,padding:2}}>✕</button>
              </div>
            </div>
            {/* table */}
            <div style={{overflowY:'auto',flex:1}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead style={{position:'sticky',top:0,background:'var(--surface)',zIndex:1}}>
                  <tr style={{borderBottom:'2px solid var(--border)'}}>
                    <th style={{textAlign:'left',padding:'8px 20px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>KEYWORDS</th>
                    <th style={{textAlign:'center',padding:'8px 10px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>FUNNEL</th>
                    <th style={{textAlign:'right',padding:'8px 14px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>SV</th>
                    <th style={{textAlign:'right',padding:'8px 20px 8px 10px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>POS PREV → CURR</th>
                  </tr>
                </thead>
                <tbody>
                  {(()=>{const seenW=new Set<string>();return RANK_11_100.filter(r=>{const k=r.kw.replace(/\s+/g,' ').trim().toLowerCase();if(seenW.has(k))return false;seenW.add(k);return true;});})().map((r,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid var(--border)',background:i%2===0?'transparent':'rgba(0,0,0,0.02)'}}>
                      <td style={{padding:'7px 20px',color:'var(--text1)',fontWeight:500,fontFamily:"'Inter',sans-serif",fontSize:12}}>{r.kw}</td>
                      <td style={{padding:'7px 10px',textAlign:'center'}}>
                        <span style={{fontSize:9,fontWeight:700,borderRadius:4,padding:'2px 6px',background:r.funnel==='TOFU'?'rgba(26,86,219,.12)':r.funnel==='MOFU'?'rgba(5,150,105,.12)':'rgba(180,83,9,.12)',color:r.funnel==='TOFU'?'#1A56DB':r.funnel==='MOFU'?'#059669':'#B45309',fontFamily:"'DM Mono',monospace"}}>{r.funnel}</span>
                      </td>
                      <td style={{padding:'7px 14px',textAlign:'right',color:'var(--text2)',fontFamily:"'DM Mono',monospace",fontSize:11}}>{r.sv>0?r.sv.toLocaleString():'-'}</td>
                      <td style={{padding:'7px 20px 7px 10px',textAlign:'right',fontFamily:"'DM Mono',monospace",fontSize:11,color:'var(--text2)',whiteSpace:'nowrap'}}>
                        {r.prev==='-'?101:'#'+r.prev} <span style={{color:'var(--text3)'}}>→</span> <span style={{color:'#0891B2',fontWeight:700}}>#{r.cur}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* footer */}
            <div style={{padding:'10px 20px',borderTop:'1px solid var(--border)',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Scroll to view all {RANK_11_100.length} keywords</span>
              <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Click outside to close</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Not Ranking Modal ── */}
      {modalNR && <NRModal onClose={()=>setModalNR(false)} />}

      {/* ── AIO Keywords Modal ── */}
      {modalAIO && (
        <div onClick={()=>setModalAIO(false)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:9000,display:'flex',alignItems:'center',justifyContent:'center',padding:24}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'var(--surface)',borderRadius:16,width:'100%',maxWidth:780,maxHeight:'82vh',display:'flex',flexDirection:'column',boxShadow:'0 24px 64px rgba(0,0,0,.25)',border:'1px solid var(--border)'}}>
            {/* header */}
            <div style={{padding:'16px 20px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <span style={{fontSize:15,fontWeight:700,color:'var(--text1)',fontFamily:"'Inter',sans-serif"}}>AIO Keywords — Dec 09, 2026</span>
                <span style={{background:'#4338CA',color:'#fff',fontSize:11,fontWeight:700,borderRadius:20,padding:'2px 10px',fontFamily:"'DM Mono',monospace"}}>{AIO_KEYWORDS.length} Keywords</span>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:14}}>
                <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Source: Semrush · 11 Category With AIO Data.csv</span>
                <button onClick={()=>setModalAIO(false)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--text2)',fontSize:18,lineHeight:1,padding:2}}>✕</button>
              </div>
            </div>
            {/* table */}
            <div style={{overflowY:'auto',flex:1}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead style={{position:'sticky',top:0,background:'var(--surface)',zIndex:1}}>
                  <tr style={{borderBottom:'2px solid var(--border)'}}>
                    <th style={{textAlign:'left',padding:'8px 20px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>KEYWORDS</th>
                    <th style={{textAlign:'center',padding:'8px 10px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>FUNNEL</th>
                    <th style={{textAlign:'right',padding:'8px 14px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>SV</th>
                    <th style={{textAlign:'right',padding:'8px 20px 8px 10px',color:'var(--text3)',fontWeight:600,fontFamily:"'DM Mono',monospace",fontSize:10,letterSpacing:'.06em'}}>POS PREV → CURR</th>
                  </tr>
                </thead>
                <tbody>
                  {(()=>{const seen=new Set<string>();return AIO_KEYWORDS.filter(r=>{const k=r.kw.replace(/\s+/g,' ').trim().toLowerCase();if(seen.has(k))return false;seen.add(k);return true;});})().map((r,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid var(--border)',background:i%2===0?'transparent':'rgba(0,0,0,0.02)'}}>
                      <td style={{padding:'7px 20px',color:'var(--text1)',fontWeight:500,fontFamily:"'Inter',sans-serif",fontSize:12}}>{r.kw}</td>
                      <td style={{padding:'7px 10px',textAlign:'center'}}>
                        <span style={{fontSize:9,fontWeight:700,borderRadius:4,padding:'2px 6px',background:r.funnel==='TOFU'?'rgba(26,86,219,.12)':r.funnel==='MOFU'?'rgba(5,150,105,.12)':'rgba(180,83,9,.12)',color:r.funnel==='TOFU'?'#1A56DB':r.funnel==='MOFU'?'#059669':'#B45309',fontFamily:"'DM Mono',monospace"}}>{r.funnel}</span>
                      </td>
                      <td style={{padding:'7px 14px',textAlign:'right',color:'var(--text2)',fontFamily:"'DM Mono',monospace",fontSize:11}}>{r.sv>0?r.sv.toLocaleString():'-'}</td>
                      <td style={{padding:'7px 20px 7px 10px',textAlign:'right',fontFamily:"'DM Mono',monospace",fontSize:11,color:'var(--text2)',whiteSpace:'nowrap'}}>
                        {r.prev==='NR'||r.prev==='-'?101:'#'+r.prev} <span style={{color:'var(--text3)'}}>→</span> <span style={{color:'#4338CA',fontWeight:700}}>{r.cur==='NR'||r.cur==='-'?101:'#'+r.cur}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* footer */}
            <div style={{padding:'10px 20px',borderTop:'1px solid var(--border)',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Scroll to view all {AIO_KEYWORDS.length} AIO keywords · Dec 02 → Dec 09</span>
              <span style={{fontSize:10,color:'var(--text3)',fontFamily:"'DM Mono',monospace"}}>Click outside to close</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
