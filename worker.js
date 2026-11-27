const BASE = "https://worldofwarcraft.blizzard.com";
const HEADERS = { "User-Agent": "Mozilla/5.0 (discord-armory-bot)" };
const CACHE = { cf: { cacheTtl: 300, cacheEverything: true } }; // 5분 저장

// 결과 메시지를 몇 분 뒤에 지울지 (버튼을 누르면 이 시간이 다시 시작됨)
// 확인은 10분마다 해서, 실제로는 이 시간 ~ 이 시간 + 10분 사이에 지워짐
const DELETE_AFTER_MINUTES = 5;

// 긴 글을 직접 줄바꿈할 때 한 줄의 최대 칸 수 (한글 2칸, 영어/숫자 1칸, 앞의 "   • " 5칸 포함)
// 디스코드 화면에서 줄이 들쭉날쭉하면 이 숫자를 줄여 보세요
const WRAP_COLS = 52;

// 직업 번호 -> 한글 이름
const CLASS_KO = { 1: "전사", 2: "성기사", 3: "사냥꾼", 4: "도적", 5: "사제", 6: "죽음의 기사", 7: "주술사", 8: "마법사", 9: "흑마법사", 10: "수도사", 11: "드루이드", 12: "악마사냥꾼", 13: "기원사" };

// 전문기술 번호 -> 한글 이름 (전투정보실 데이터에는 영어로 들어 있어서)
const PROF_KO = { 164: "대장기술", 165: "가죽세공", 171: "연금술", 182: "약초채집", 186: "채광", 197: "재봉술", 202: "기계공학", 333: "마법부여", 393: "무두질", 755: "보석세공", 773: "주문각인", 185: "요리", 129: "응급치료", 356: "낚시", 794: "고고학" };

// 진영 -> 카드 왼쪽 띠 색 (모르면 기본 갈색)
const FACTION_COLOR = { HORDE: 0xb71c1c, ALLIANCE: 0x1a6aff };
const DEFAULT_COLOR = 0xc79c6e;

// 등급 -> 글씨 색 번호 (디스코드 코드 상자에서 쓸 수 있는 색 중에서)
// 32 초록, 33 노랑, 34 파랑, 35 분홍, 36 하늘
// 일반/하급은 흰색, 회색이 다크모드/라이트모드 한쪽에서 안 보여서 색을 쓰지 않음(기본 글씨색)
const QUALITY_ANSI = { UNCOMMON: "32", RARE: "34", EPIC: "35", LEGENDARY: "33", ARTIFACT: "33", HEIRLOOM: "36" };
const ESC = "\u001b";
const FENCE = "\u0060\u0060\u0060"; // 코드 상자를 여는/닫는 표시

// 버튼이 눌렀을 때 돌려주는 표시 (글자 앞부분): gear = 펼치기, fold = 접기
const GEAR_BUTTON_PREFIX = "gear:";
const FOLD_BUTTON_PREFIX = "fold:";

// 무기 종류 번호 -> 모양 아이콘 (아이템 분류가 '무기'일 때)
const WEAPON_ICON = {
  0: "🪓", // 한손 도끼
  1: "🪓", // 양손 도끼
  2: "🏹", // 활
  3: "🔫", // 총
  4: "🔨", // 한손 둔기
  5: "🔨", // 양손 둔기
  6: "🔱", // 장창
  7: "🗡️", // 한손 도검
  8: "🗡️", // 양손 도검
  9: "🗡️", // 전쟁글레이브
  10: "🧹", // 지팡이
  11: "🥊", // 곰 발톱
  12: "🥊", // 고양이 발톱
  13: "🥊", // 장착 무기
  14: "🔧", // 기타
  15: "🔪", // 단검
  16: "🎯", // 투척 무기
  17: "🔱", // 창
  18: "🏹", // 석궁
  19: "🧹", // 마법봉
  20: "🎣", // 낚싯대
};

// 장비 칸: keys = 데이터 이름(여러 개면 한 칸에 같이 표시), icon = 이모지, label = 제목
// 디스코드 카드 하나에는 칸이 25개까지만 들어가서, 반지 2개와 장신구 2개는 각각 한 칸에 묶음
const SLOTS = [
  { keys: ["head"], icon: "👒", label: "머리" },
  { keys: ["neck"], icon: "📿", label: "목걸이" },
  { keys: ["shoulder"], icon: "🎽", label: "어깨" },
  { keys: ["back"], icon: "🧣", label: "등" },
  { keys: ["chest"], icon: "🥋", label: "가슴" },
  { keys: ["shirt"], icon: "👕", label: "속옷" },
  { keys: ["tabard"], icon: "🚩", label: "휘장" },
  { keys: ["wrist"], icon: "⌚", label: "손목" },
  { keys: ["hand"], icon: "🧤", label: "손" },
  { keys: ["waist"], icon: "🎗️", label: "허리" },
  { keys: ["leg"], icon: "👖", label: "다리" },
  { keys: ["foot"], icon: "👢", label: "발" },
  { keys: ["leftFinger", "rightFinger"], icon: "💍", label: "반지" },
  { keys: ["leftTrinket", "rightTrinket"], icon: "🧿", label: "장신구" },
];

// 무기 칸 (이모지는 무기 종류에 따라 자동)
const WEAPON_SLOTS = [
  { keys: ["weapon"], icon: null, label: "주무기" },
  { keys: ["offhand"], icon: null, label: "부무기" },
  { keys: ["ranged"], icon: null, label: "원거리" },
];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "GET") {
      // 명령어 등록용 주소 (명령어를 추가하거나 바꿀 때 한 번 열어 줌)
      if (url.pathname === "/register" && url.searchParams.get("key") === env.REGISTER_KEY) {
        return await registerCommands(env);
      }
      return new Response("전투정보 봇이 작동 중입니다.");
    }
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

    const body = await request.text();
    if (!(await verifyDiscord(request, body, env.DISCORD_PUBLIC_KEY))) {
      return new Response("Bad signature", { status: 401 });
    }

    const interaction = JSON.parse(body);
    if (interaction.type === 1) return json({ type: 1 }); // 디스코드의 확인용 PING

    // 명령어 (/누구, 예전 /장비도 같은 결과)
    if (interaction.type === 2) {
      const cmd = interaction.data.name;
      if (cmd === "누구" || cmd === "장비") {
        const opt = (interaction.data.options || []).find((o) => o.name === "이름");
        const rawName = opt ? opt.value : "";
        ctx.waitUntil(handleLookup(env, interaction, rawName));
        return json({ type: 5 }); // "생각하는 중..." 표시 후 결과를 따로 보냄
      }
      // /퀘 (퀘스트 검색), /던전 (던전 퀘스트 목록)
      if (cmd === "퀘" || cmd === "던전") {
        const opt = (interaction.data.options || [])[0];
        ctx.waitUntil(handleQuestCommand(env, interaction, cmd, opt ? opt.value : ""));
        return json({ type: 5 });
      }
    }

    // 버튼 (장비 자세히 보기 / 장비 접기): 같은 메시지를 바꿔 줌
    if (interaction.type === 3) {
      const id = (interaction.data && interaction.data.custom_id) || "";
      if (id.startsWith(GEAR_BUTTON_PREFIX)) {
        ctx.waitUntil(handleToggle(env, interaction, id.slice(GEAR_BUTTON_PREFIX.length), true));
        return json({ type: 6 }); // 메시지를 바꿀 테니 잠시만 기다리라는 신호
      }
      if (id.startsWith(FOLD_BUTTON_PREFIX)) {
        ctx.waitUntil(handleToggle(env, interaction, id.slice(FOLD_BUTTON_PREFIX.length), false));
        return json({ type: 6 });
      }
      // 퀘스트/던전 화면의 선택 메뉴와 버튼
      if (/^(qz|qq|qb|qr|dz|dq|dp|db):/.test(id)) {
        ctx.waitUntil(handleQuestComponent(env, interaction));
        return json({ type: 6 });
      }
    }

    return json({ type: 4, data: { content: "알 수 없는 명령이에요." } });
  },

  // 10분마다 자동 실행: 지울 시간이 된 메시지를 삭제
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sweepMessages(env));
  },
};

function json(obj) {
  return new Response(JSON.stringify(obj), { headers: { "Content-Type": "application/json" } });
}

function hexToBytes(hex) {
  return Uint8Array.from(hex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
}

async function verifyDiscord(request, body, publicKeyHex) {
  const sig = request.headers.get("X-Signature-Ed25519");
  const ts = request.headers.get("X-Signature-Timestamp");
  if (!sig || !ts || !publicKeyHex) return false;
  const data = new TextEncoder().encode(ts + body);
  const attempts = [{ name: "Ed25519" }, { name: "NODE-ED25519", namedCurve: "NODE-ED25519" }];
  for (const alg of attempts) {
    try {
      const key = await crypto.subtle.importKey("raw", hexToBytes(publicKeyHex), alg, false, ["verify"]);
      return await crypto.subtle.verify(alg.name, key, hexToBytes(sig), data);
    } catch (e) {
      // 다음 방식 시도
    }
  }
  return false;
}

// 명령어 등록 (/누구 하나만 남김. 이 주소를 열면 디스코드 목록에서 /장비가 사라짐)
async function registerCommands(env) {
  const commands = [
    {
      name: "누구",
      description: "와우 포에버 캐릭터의 정보와 장비를 조회합니다",
      type: 1,
      options: [{ type: 3, name: "이름", description: "인게임 이름 (예: 바나 곤)", required: true }],
    },
    {
      name: "퀘",
      description: "퀘스트를 검색합니다 (퀘스트/몹/NPC/지역 이름)",
      type: 1,
      options: [{ type: 3, name: "검색어", description: "예: 평원 사자, 99년 묵은 와인", required: true }],
    },
    {
      name: "던전",
      description: "던전에서 할 수 있는 퀘스트 목록을 보여줍니다",
      type: 1,
      options: [{ type: 3, name: "이름", description: "예: 통곡의 동굴, 통곡의동굴", required: true }],
    },
  ];
  const path = env.GUILD_ID
    ? `applications/${env.DISCORD_APP_ID}/guilds/${env.GUILD_ID}/commands`
    : `applications/${env.DISCORD_APP_ID}/commands`;
  const res = await fetch(`https://discord.com/api/v10/${path}`, {
    method: "PUT",
    headers: { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (res.ok) return new Response("명령어 등록 완료! 디스코드에서 /누구, /퀘, /던전 을 입력해 보세요.");
  return new Response("등록 실패: " + res.status + " " + (await res.text()), { status: 500 });
}

// 이 메시지를 몇 분 뒤에 지우도록 기록 (이미 기록돼 있으면 시간을 새로 시작 = 연장)
// MSG_KV가 연결돼 있지 않으면 아무것도 하지 않음
async function scheduleDelete(env, msg) {
  if (!env.MSG_KV || !msg || !msg.id || !msg.channel_id) return;
  try {
    await env.MSG_KV.put("m:" + msg.channel_id + ":" + msg.id, "1", {
      metadata: { exp: Date.now() + DELETE_AFTER_MINUTES * 60000 },
      expirationTtl: 86400, // 혹시 못 지워도 하루 뒤 기록은 자동으로 정리됨
    });
  } catch (e) {
    console.log("삭제 예약 실패:", String(e));
  }
}

// 지울 시간이 된 메시지를 찾아서 삭제
async function sweepMessages(env) {
  if (!env.MSG_KV) return;
  const now = Date.now();
  let cursor;
  do {
    const page = await env.MSG_KV.list({ prefix: "m:", cursor });
    for (const k of page.keys) {
      const exp = k.metadata && k.metadata.exp;
      if (!exp || exp > now) continue; // 아직 지울 시간이 아님
      const parts = k.name.split(":"); // m : 채널번호 : 메시지번호
      const res = await fetch(`https://discord.com/api/v10/channels/${parts[1]}/messages/${parts[2]}`, {
        method: "DELETE",
        headers: { Authorization: `Bot ${env.DISCORD_TOKEN}` },
      });
      // 지웠거나(204), 이미 없으면(404) 기록도 지움. 그 외에는 다음 번에 다시 시도
      if (res.status === 204 || res.status === 404) await env.MSG_KV.delete(k.name);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function metaContent(html, key) {
  const a = new RegExp(`<meta[^>]*(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i");
  const b = new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i");
  const m = html.match(a) || html.match(b);
  return m ? decodeEntities(m[1]).trim() : "";
}

// 페이지 안에 들어 있는 캐릭터 데이터 덩어리를 읽음
function readCharacterState(html) {
  const m = html.match(/var characterProfileInitialState = (\{[\s\S]*?\});\s*<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]).character || null;
  } catch (e) {
    return null;
  }
}

// 장비 종류 아이콘 (무기 모양, 방패, 우상 등)
function kindIcon(it) {
  const cls = it.item_class && it.item_class.id;
  const sub = it.item_subclass && it.item_subclass.id;
  if (cls === 2) return WEAPON_ICON[sub] || "⚔️"; // 무기
  if (cls === 4) return sub === 6 ? "🛡️" : "🔮"; // 방패, 그 외 보조 장비(우상 등)
  return "⚔️"; // 모르는 종류의 기본 아이콘
}

// 설명 글을 코드 상자 안에 넣어도 안전하게 정리 (줄바꿈, 따옴표 모양 글자 제거)
function cleanDetail(s) {
  return String(s).replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").replace(/\u0060/g, "'").trim();
}

function clip(s, n) {
  return s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s;
}

// 글자 하나가 차지하는 칸 수 (영어/숫자 1칸, 한글 등은 2칸)
function charCols(ch) {
  return ch.codePointAt(0) < 0x80 ? 1 : 2;
}

function strCols(s) {
  let n = 0;
  for (const ch of s) n += charCols(ch);
  return n;
}

// 긴 글을 width칸 안에서 줄바꿈 (띄어쓰기에서 끊고, 너무 긴 단어는 글자 단위로 끊음)
function wrapText(text, width) {
  const lines = [];
  let cur = "";
  // 너무 긴 단어를 글자 단위로 끊어서 나머지를 돌려줌
  const hardBreak = (w) => {
    let piece = "";
    for (const ch of w) {
      if (strCols(piece + ch) > width) {
        lines.push(piece);
        piece = ch;
      } else {
        piece += ch;
      }
    }
    return piece;
  };
  for (const w of text.split(" ")) {
    if (!w) continue;
    if (!cur) {
      cur = strCols(w) <= width ? w : hardBreak(w);
    } else if (strCols(cur + " " + w) <= width) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = strCols(w) <= width ? w : hardBreak(w);
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

// 아이템의 스펙을 하나씩 따로 모음 (부위·재질, 무기 수치, 방어도, 능력치, 효과)
// 아이템 레벨은 이름 줄에 이미 있어서 따로 넣지 않음
function itemTooltipParts(it) {
  const parts = [];
  // 부위와 재질 (가슴 가죽, 등 천 등). 재질이 '기타'면 뺌
  const kinds = [];
  if (it.inventory_type && it.inventory_type.name) kinds.push(it.inventory_type.name);
  if (it.item_subclass && it.item_subclass.name && it.item_subclass.name !== "기타") kinds.push(it.item_subclass.name);
  if (kinds.length) parts.push(kinds.join(" "));
  // 무기라면 공격력, 속도, 초당 공격력
  if (it.weapon) {
    if (it.weapon.damage && it.weapon.damage.display_string) parts.push(it.weapon.damage.display_string);
    if (it.weapon.attack_speed && it.weapon.attack_speed.display_string) parts.push(it.weapon.attack_speed.display_string);
    if (it.weapon.dps && it.weapon.dps.display_string) parts.push(it.weapon.dps.display_string);
  }
  // 방어도
  if (it.armor && it.armor.value) parts.push("방어도 " + it.armor.value);
  // 능력치
  for (const s of it.stats || []) {
    if (s.display && s.display.display_string) parts.push(s.display.display_string);
  }
  // 착용 효과, 사용 효과
  for (const sp of it.spells || []) {
    if (sp.description) parts.push(sp.description);
  }
  return parts.map(cleanDetail).filter(Boolean);
}

// 아이템 하나: "아이콘 이름(등급 색) (아이템 레벨 N)" + 아래에 스펙을 한 줄에 하나씩 (• 로 표시)
// 줄이 길면 직접 줄을 나누고, 이어지는 줄은 • 뒤 글씨가 시작하는 자리에 맞춰 들여씀
// detailMax = 스펙 줄들에 쓸 수 있는 전체 글자 수 (모자라면 뒤쪽 스펙부터 줄임)
function itemLines(it, icon, detailMax) {
  const emoji = icon || kindIcon(it);
  const color = QUALITY_ANSI[it.quality && it.quality.type];
  const name = color ? ESC + "[" + color + "m" + it.name + ESC + "[0m" : it.name;
  const lv = it.level && it.level.value ? " (아이템 레벨 " + it.level.value + ")" : "";
  const first = emoji + " " + name + lv;

  const textCols = WRAP_COLS - 5; // 앞의 "   • "(5칸)을 뺀 글씨 칸 수
  const lineCost = (arr) => arr.reduce((a, l) => a + l.length + 6, 0); // 줄마다 앞 5칸 + 줄바꿈 1
  const blocks = [];
  let remaining = detailMax;
  for (const p of itemTooltipParts(it)) {
    const wrapped = wrapText(p, textCols);
    const cost = lineCost(wrapped);
    if (cost <= remaining) {
      blocks.push(wrapped);
      remaining -= cost;
      continue;
    }
    // 남은 글자 수가 모자라면 이 항목을 줄여서 넣고 끝냄
    let n = p.length;
    while (n >= 20) {
      n -= 8;
      const shorter = wrapText(clip(p, n), textCols);
      if (lineCost(shorter) <= remaining) {
        blocks.push(shorter);
        break;
      }
    }
    break;
  }

  // 스펙 줄은 색을 쓰지 않음 (다크모드와 라이트모드 모두에서 잘 보이도록)
  const out = [];
  for (const b of blocks) {
    b.forEach((line, i) => out.push((i === 0 ? "   • " : "     ") + line));
  }
  return [first].concat(out).join("\n");
}

// 한 칸의 박스 (아이템이 둘이면 위아래로)
// detailMax는 숫자 하나(모든 아이템에 같은 값) 또는 아이템마다 다른 숫자 목록
function slotBlock(items, detailMax) {
  return (
    FENCE +
    "ansi\n" +
    items.map((x, i) => itemLines(x.it, x.icon, Array.isArray(detailMax) ? detailMax[i] : detailMax)).join("\n") +
    "\n" +
    FENCE
  );
}

// 장비 칸 정의에서, 끼고 있는 칸만 모음
function buildEntries(gear, defs) {
  const entries = [];
  for (const def of defs) {
    const items = def.keys
      .map((k) => gear[k])
      .filter((it) => it && it.name)
      .map((it) => ({ it, icon: def.icon }));
    if (items.length) entries.push({ label: def.label, items });
  }
  return entries;
}

// 아이템의 스펙을 전부 보여주려면 필요한 글자 수 (줄을 나눈 뒤 기준)
function itemDetailNeed(it) {
  const textCols = WRAP_COLS - 5;
  let n = 0;
  for (const p of itemTooltipParts(it)) {
    for (const l of wrapText(p, textCols)) n += l.length + 6;
  }
  return n;
}

// 필요한 양이 적은 것부터 그만큼 채워 주고, 남은 글자 수는 더 필요한 쪽이 똑같이 나눠 가짐
function waterFill(needs, total) {
  const order = needs.map((_, i) => i).sort((a, b) => needs[a] - needs[b]);
  const out = new Array(needs.length).fill(0);
  let rem = Math.max(0, total);
  let k = order.length;
  for (const i of order) {
    const a = Math.floor(Math.min(needs[i], rem / k));
    out[i] = a;
    rem -= a;
    k--;
  }
  return out;
}

// 칸들을 제목이 붙은 칸(field)으로 만듦. 전체 글자 수가 totalBudget을 넘지 않도록 스펙 길이를 조절
// 짧은 칸이 남긴 글자 수는 긴 칸이 가져가고, 한 칸 안의 아이템끼리도 같은 방식으로 나눔
function buildSlotFields(entries, totalBudget) {
  if (!entries.length) return [];
  const info = entries.map((e) => {
    const firsts = e.items.map((x) => itemLines(x.it, x.icon, 0).length);
    const fixed = 12 + e.label.length + firsts.reduce((a, b) => a + b, 0) + (e.items.length - 1);
    const needs = e.items.map((x) => itemDetailNeed(x.it));
    return { fixed, needs, total: fixed + needs.reduce((a, b) => a + b, 0) };
  });
  const alloc = waterFill(
    info.map((i) => i.total),
    totalBudget
  );
  return entries.map((e, i) => {
    const detailTotal = Math.max(0, alloc[i] - info[i].fixed);
    const per = waterFill(info[i].needs, detailTotal);
    return { name: e.label, value: slotBlock(e.items, per), inline: false };
  });
}

// 특성을 "야성/회복 (32/10)" 모양으로 (포인트 많은 순)
function fmtSpecs(specs) {
  const list = (specs || [])
    .filter((s) => s.spentPoints > 0)
    .sort((a, b) => b.spentPoints - a.spentPoints);
  if (!list.length) return "";
  return list.map((s) => s.name).join("/") + " (" + list.map((s) => s.spentPoints).join("/") + ")";
}

// 전문기술을 두 줄로: "채광 119 · 기계공학 60" / "요리 4 · 낚시 1" (현재 숙련도만)
function fmtProfs(p) {
  if (!p) return "";
  const one = (x) => {
    const t = x.tiers && x.tiers[0];
    const name = PROF_KO[x.id] || x.name || "";
    return t ? name + " " + t.skillPoints : name;
  };
  const pri = (p.primaries || []).map(one).filter(Boolean).join(" · ");
  const sec = (p.secondaries || []).map(one).filter(Boolean).join(" · ");
  const lines = [];
  if (pri) lines.push(pri);
  if (sec) lines.push(sec);
  return lines.join("\n");
}

async function fetchCharacter(rawName) {
  const slug = rawName.trim().replace(/\s+/g, "-"); // 공백 -> 하이픈
  if (!slug || slug.length > 60 || /[\/?#\\]/.test(slug)) {
    return { error: "이름 형식이 올바르지 않아요." };
  }
  const url = `${BASE}/ko-kr/forever/kr/armory/character/${encodeURIComponent(slug)}`;

  const res = await fetch(url, { headers: HEADERS, ...CACHE });
  if (res.status === 404) return { error: `'${rawName}' 캐릭터를 찾지 못했어요.` };
  if (!res.ok) {
    return {
      error:
        res.status >= 500
          ? "지금 블리자드 전투정보실이 불안정해요. 잠시 뒤 다시 시도해 주세요."
          : `전투정보실이 오류를 돌려줬어요 (${res.status}).`,
    };
  }

  const html = await res.text();
  const st = readCharacterState(html);
  const title = metaContent(html, "og:title");

  // 직업: 페이지 데이터에서 번호로 한글 이름을 찾음
  let cls = "";
  if (st && st.class) cls = CLASS_KO[st.class.id] || st.class.name || "";
  if (!cls) {
    const cm = html.match(/"class":\{"id":(\d+),"name":"([^"]*)"/);
    if (cm) cls = CLASS_KO[cm[1]] || cm[2];
  }

  // 진영: HORDE 또는 ALLIANCE
  let faction = (st && st.faction && st.faction.enum) || "";
  if (!faction) {
    const fm = html.match(/"faction":\{"id":\d+,"name":"[^"]*","enum":"([A-Z]+)"/);
    if (fm) faction = fm[1];
  }

  // 레벨, 아이템 레벨, 종족, 길드: 페이지 데이터에서 바로 읽음
  let level = "";
  let ilvl = "";
  let race = "";
  let guild = "";
  if (st && st.level) {
    level = String(st.level);
    ilvl = st.averageItemLevel != null ? String(st.averageItemLevel) : "";
    race = (st.race && st.race.name) || "";
    guild = (st.guild && st.guild.name) || "";
  } else {
    // 예비: 페이지 요약문에서 읽음 (영어 'ilvl', 한글 '레벨' 둘 다 처리)
    const desc = metaContent(html, "og:description") || metaContent(html, "description");
    const m = desc.match(/^(.+?)\s*(?:[❮<](.*?)[❯>])?\s*-\s*(\d+)\s+(.*?),\s*(\d+)\s*(?:ilvl|레벨)\s*$/);
    if (!m) {
      console.log("읽지 못한 요약문:", desc);
      return { error: `'${rawName}' 정보를 읽지 못했어요. 이름을 확인해 주세요.` };
    }
    guild = (m[2] || "").trim();
    level = m[3];
    race = m[4].replace("character.class", "").trim();
    ilvl = m[5];
  }

  // 특성, 전문기술
  const spec = fmtSpecs(st && st.specs);
  const prof = fmtProfs(st && st.professions);

  // 장비 전체 (끼고 있지 않은 칸은 없음)
  const gear = (st && st.gear) || {};

  return {
    name: (title.split(" - ")[0] || "").trim() || rawName.trim(),
    guild,
    level,
    race,
    ilvl,
    cls,
    faction,
    spec,
    prof,
    gear,
    slug,
    url,
  };
}

// 디스코드에 결과를 보냄 ("생각하는 중..." 메시지나 눌린 버튼의 메시지를 결과로 바꿈)
// 바뀐 메시지 정보(번호 등)를 돌려줌
async function sendResult(env, interaction, payload) {
  const res = await fetch(`https://discord.com/api/v10/webhooks/${env.DISCORD_APP_ID}/${interaction.token}/messages/@original`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  try {
    return await res.json();
  } catch (e) {
    return null;
  }
}

// 버튼 한 줄 만들기
function buttonRow(label, emoji, customId) {
  return [
    {
      type: 1,
      components: [{ type: 2, style: 2, label, emoji: { name: emoji }, custom_id: customId }],
    },
  ];
}

// 카드 하나: 기본 정보, 전문기술, 무기(항상) + 나머지 장비 칸들(펼쳤을 때만)
function buildEmbed(d, expanded) {
  const fields = [
    { name: "레벨", value: d.level, inline: true },
    { name: "직업", value: d.cls || "확인 안 됨", inline: true },
    { name: "아이템 레벨", value: d.ilvl || "확인 안 됨", inline: true },
  ];
  if (d.race) fields.push({ name: "종족", value: d.race, inline: true });
  if (d.guild) fields.push({ name: "길드", value: "<" + d.guild + ">", inline: true });
  fields.push({ name: "특성", value: d.spec || "정보 없음", inline: true });
  // 전문기술 (주무기 위)
  if (d.prof) fields.push({ name: "전문기술", value: d.prof, inline: false });

  // 끼고 있는 무기 칸만 (공격력, 속도, 초당 공격력 등 스펙 포함). 항상 보임
  for (const f of buildSlotFields(buildEntries(d.gear, WEAPON_SLOTS), 900)) fields.push(f);
  // 나머지 장비 칸들 (끼고 있는 칸만, 스펙 포함). 펼쳤을 때만 보임
  if (expanded) {
    for (const f of buildSlotFields(buildEntries(d.gear, SLOTS), 4300)) fields.push(f);
  }

  return {
    title: d.name,
    url: d.url,
    color: FACTION_COLOR[d.faction] || DEFAULT_COLOR,
    fields: fields.slice(0, 25), // 디스코드는 카드 하나에 칸을 25개까지만 허용
  };
}

// 전체 결과: 접힌 상태는 [장비 자세히 보기], 펼친 상태는 [장비 접기] 버튼
function buildPayload(d, expanded) {
  return {
    embeds: [buildEmbed(d, expanded)],
    components: expanded
      ? buttonRow("장비 접기", "🔼", FOLD_BUTTON_PREFIX + d.slug)
      : buttonRow("장비 자세히 보기", "🔽", GEAR_BUTTON_PREFIX + d.slug),
  };
}

// /누구
async function handleLookup(env, interaction, rawName) {
  let payload;
  try {
    const d = await fetchCharacter(rawName);
    payload = d.error ? { content: d.error } : buildPayload(d, false);
  } catch (e) {
    console.log("오류:", String(e));
    payload = { content: "조회 중 오류가 발생했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  const msg = await sendResult(env, interaction, payload);
  await scheduleDelete(env, msg);
}

// 버튼: 펼치기(expand=true) / 접기(expand=false). 같은 메시지를 바꾸고 삭제 시간을 다시 시작
async function handleToggle(env, interaction, rawName, expand) {
  try {
    const d = await fetchCharacter(rawName);
    if (d.error) {
      console.log("버튼 처리 중 조회 실패:", d.error);
      return; // 오류가 나면 메시지를 그대로 둠
    }
    const msg = await sendResult(env, interaction, buildPayload(d, expand));
    await scheduleDelete(env, msg);
  } catch (e) {
    console.log("오류:", String(e));
  }
}

// =====================================================================
//  퀘스트 검색 (/퀘) 와 던전 퀘스트 목록 (/던전)
//  데이터: GitHub에 올려 둔 JSON 파일을 읽어 옴 (QuestieDB 기반, GPL-3.0)
// =====================================================================

// 데이터 파일이 있는 주소 (GitHub 저장소 이름을 바꿨다면 여기만 고치면 됨)
const DATA_BASE = "https://raw.githubusercontent.com/Vanax22/guild-quest-data/main/";

// 들여쓰기용 공백 (디스코드는 일반 공백을 줄 앞에서 지워서, 안 지워지는 넓은 공백을 씀)
const IND = "  ";
const QUEST_COLOR = 0xb71c1c; // 호드 길드라서 빨간색
const SELECT_MAX = 25; // 디스코드 선택 메뉴는 25개까지
const PAGE_CHARS = 3300; // 던전 목록 한 쪽의 최대 글자 수

const QCLASS = { 1: "전사", 2: "성기사", 4: "사냥꾼", 8: "도적", 16: "사제", 64: "주술사", 128: "마법사", 256: "흑마법사", 1024: "드루이드" };
const QSKILL = { 164: "대장기술", 165: "가죽세공", 171: "연금술", 182: "약초채집", 186: "채광", 197: "재봉술", 202: "기계공학", 333: "마법부여", 393: "무두질", 185: "요리", 129: "응급치료", 356: "낚시", 762: "탈것 타기" };

// 던전 이름 줄임말 (영어 이름 -> 자주 쓰는 말). 필요하면 여기에 추가
const DUNGEON_ALIAS = {
  "Wailing Caverns": ["통곡", "와케"],
  "The Deadmines": ["데드마인", "폐광"],
  "Shadowfang Keep": ["그송성", "송곳니성채"],
  "Blackfathom Deeps": ["검은심연", "블핏"],
  "The Stockade": ["감옥", "스톡"],
  "Gnomeregan": ["놈리건"],
  "Razorfen Kraul": ["가시덩굴우리", "우리"],
  "Razorfen Downs": ["가시덩굴구릉", "구릉"],
  "Scarlet Monastery": ["수도원", "스칼렛", "붉은십자군"],
  "Uldaman": ["울다만"],
  "Zul'Farrak": ["줄파락"],
  "Maraudon": ["마라우돈"],
  "The Temple of Atal'Hakkar": ["아탈학카르", "가라앉은사원"],
  "Blackrock Depths": ["검은바위나락", "블랙락", "나락"],
  "Blackrock Spire": ["검은바위첨탑", "첨탑", "하층", "상층"],
  "Stratholme": ["스트라스홀름", "스트라텀", "스트랏"],
  "Scholomance": ["스콜로맨스", "스칼로"],
  "Dire Maul": ["디엠", "혈투의전장"],
  "Ragefire Chasm": ["성난불길", "RFC"],
  "Zul'Gurub": ["줄구룹"],
};

let QD = null; // 데이터 (한 번 읽으면 메모리에 보관)
let TIPS = { at: 0, data: {} }; // 팁 (5분마다 새로 읽음)

function qNorm(s) {
  return String(s || "").toLowerCase().replace(/[\s'’`·\-_.,!?:;()\[\]{}"“”~…]/g, "");
}
function qClip(s, n) {
  s = String(s || "");
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

async function loadQuestData() {
  if (!QD) {
    const res = await fetch(DATA_BASE + "forever-quest-data.json", { cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!res.ok) throw new Error("데이터 파일을 읽지 못했어요 (" + res.status + ")");
    QD = buildQuestIndex(await res.json());
  }
  if (Date.now() - TIPS.at > 300000) {
    try {
      const r2 = await fetch(DATA_BASE + "tips.json", { cf: { cacheTtl: 300, cacheEverything: true } });
      if (r2.ok) TIPS = { at: Date.now(), data: await r2.json() };
      else TIPS.at = Date.now();
    } catch (e) {
      TIPS.at = Date.now();
    }
  }
  return QD;
}

// ---------- 이름/위치 도우미 ----------
function zName(D, z) {
  return D.z[z] || "";
}
function locText(D, s) {
  return (zName(D, s[0]) || "알 수 없는 지역") + " " + Math.round(s[2]) + ", " + Math.round(s[3]);
}
function npcName(D, id) {
  return D.n[id] ? D.n[id][0] : "(이름 모름)";
}
function npcLoc(D, id) {
  const e = D.n[id];
  if (!e) return "(정보 없음)";
  return e[1][0] ? e[0] + " (" + locText(D, e[1][0]) + ")" : e[0];
}
function objLoc(D, id) {
  const e = D.o[id];
  if (!e) return "(정보 없음)";
  return e[1][0] ? e[0] + " (" + locText(D, e[1][0]) + ")" : e[0];
}
function itemName(D, id) {
  return D.i[id] ? D.i[id][0] : "(아이템)";
}
// 몹이 사는 곳: 많은 곳 2군데까지 "지역 x, y"
function mobWhere(D, id) {
  const e = D.n[id];
  if (!e || !e[1].length) return "";
  return e[1].slice(0, 2).map((s) => locText(D, s)).join(" / ");
}
function dropperText(D, itemId) {
  const it = D.i[itemId];
  if (!it) return "";
  const parts = [];
  for (const n of it[1].slice(0, 3)) {
    const w = mobWhere(D, n);
    parts.push(npcName(D, n) + (w ? " (" + w.split(" / ")[0] + ")" : ""));
  }
  for (const o of it[2].slice(0, 1)) parts.push(objLoc(D, o));
  return parts.join(", ");
}

function giverList(D, q, which) {
  // which: "s"(받는 곳) / "f"(완료 곳)
  const g = q[which] || [[], [], []];
  const out = [];
  for (const id of g[0] || []) out.push(npcLoc(D, id));
  for (const id of g[1] || []) out.push(objLoc(D, id) + " [오브젝트]");
  for (const id of g[2] || []) {
    const d = dropperText(D, id);
    out.push("아이템 '" + itemName(D, id) + "' 사용" + (d ? " (드롭: " + d + ")" : ""));
  }
  return out;
}
function listShort(arr, max) {
  if (arr.length <= max) return arr.join(", ");
  return arr.slice(0, max).join(", ") + " 외 " + (arr.length - max) + "곳";
}
function firstGiverZone(D, q) {
  const g = (q.s || [[], [], []])[0] || [];
  for (const id of g) {
    const e = D.n[id];
    if (e && e[1][0]) return e[1][0][0];
  }
  return 0;
}

// 퀘스트 목표 줄 만들기
function targetLines(D, q) {
  const lines = [];
  let count = 0;
  for (const c of q.oc || []) {
    count++;
    const w = mobWhere(D, c[0]);
    lines.push({ k: "kill", t: npcName(D, c[0]) + " 처치", w });
  }
  for (const c of q.ok || []) {
    count++;
    const id = Array.isArray(c[0]) ? c[0][0] : c[0];
    const nm = c[1] || npcName(D, id);
    lines.push({ k: "kill", t: nm + " 처치", w: mobWhere(D, id) });
  }
  for (const c of q.oo || []) {
    count++;
    const e = D.o[c[0]];
    lines.push({ k: "obj", t: (e ? e[0] : "(오브젝트)") + " 찾아서 사용", w: e && e[1][0] ? locText(D, e[1][0]) : "" });
  }
  for (const c of q.oi || []) {
    count++;
    const d = dropperText(D, c[0]);
    lines.push({ k: "item", t: itemName(D, c[0]) + " 모으기", w: d ? "드롭: " + d : "" });
  }
  if (q.rp) lines.push({ k: "rep", t: "평판 올리기", w: "" });
  if (q.tr) lines.push({ k: "go", t: "탐험: " + qClip(q.tr[0], 60), w: q.tr[1] && q.tr[1][0] && q.tr[1][0][1] ? zName(D, q.tr[1][0][0]) + " " + Math.round(q.tr[1][0][1][0]) + ", " + Math.round(q.tr[1][0][1][1]) : q.tr[1] && q.tr[1][0] ? zName(D, q.tr[1][0][0]) : "" });
  for (const e of q.ex || []) lines.push({ k: "go", t: qClip(e[0], 60), w: e[1] && e[1][0] ? zName(D, e[1][0]) : "" });
  // 목표가 하나뿐이고 설명문에 숫자가 딱 하나 있으면 개수로 붙임
  if (count === 1 && q.d) {
    const nums = [...q.d.matchAll(/(\d+)\s*(마리|개|명|번|구)/g)];
    if (nums.length === 1 && lines[0] && (lines[0].k === "kill" || lines[0].k === "item")) lines[0].t += " " + nums[0][1] + nums[0][2];
  }
  return lines;
}

function objectiveZone(D, q) {
  const tl = [];
  for (const c of q.oc || []) tl.push(D.n[c[0]]);
  for (const c of q.ok || []) tl.push(D.n[Array.isArray(c[0]) ? c[0][0] : c[0]]);
  for (const c of q.oo || []) tl.push(D.o[c[0]]);
  for (const e of tl) if (e && e[1][0]) return e[1][0][0];
  for (const c of q.oi || []) {
    const it = D.i[c[0]];
    if (it && it[1][0] && D.n[it[1][0]] && D.n[it[1][0]][1][0]) return D.n[it[1][0]][1][0][0];
  }
  if (q.tr && q.tr[1] && q.tr[1][0]) return q.tr[1][0][0];
  return q.z > 0 ? q.z : 0;
}

// ---------- 인덱스 만들기 ----------
function buildQuestIndex(data) {
  const D = data;
  D.children = {};
  D.list = [];
  for (const id of Object.keys(D.q)) {
    const q = D.q[id];
    if (!q.h) continue;
    for (const p of (q.p1 || []).concat(q.pg || [])) {
      (D.children[p] = D.children[p] || []).push(Number(id));
    }
  }
  for (const id of Object.keys(D.q)) {
    const q = D.q[id];
    if (!q.h) continue;
    const name = [], targets = [], npcs = [], drops = [], zones = [];
    name.push(qNorm(q.n), qNorm(q.e || ""));
    const addNpc = (arr, nid, spawnToo) => {
      const e = D.n[nid];
      if (!e) return;
      arr.push(qNorm(e[0]));
      if (spawnToo) for (const s of e[1]) zones.push(qNorm(zName(D, s[0])));
    };
    for (const c of q.oc || []) addNpc(targets, c[0], true);
    for (const c of q.ok || []) {
      for (const nid of Array.isArray(c[0]) ? c[0].slice(0, 5) : [c[0]]) addNpc(targets, nid, true);
      if (c[1]) targets.push(qNorm(c[1]));
    }
    for (const c of q.oo || []) {
      const e = D.o[c[0]];
      if (e) {
        targets.push(qNorm(e[0]));
        for (const s of e[1]) zones.push(qNorm(zName(D, s[0])));
      }
    }
    for (const c of q.oi || []) {
      const it = D.i[c[0]];
      if (!it) continue;
      targets.push(qNorm(it[0]));
      for (const n of it[1]) addNpc(drops, n, true);
      for (const o of it[2]) if (D.o[o]) drops.push(qNorm(D.o[o][0]));
    }
    for (const nid of ((q.s || [])[0] || []).concat(((q.f || [])[0]) || [])) addNpc(npcs, nid, true);
    for (const oid of ((q.s || [])[1] || []).concat(((q.f || [])[1]) || [])) if (D.o[oid]) npcs.push(qNorm(D.o[oid][0]));
    if (q.z > 0) zones.push(qNorm(zName(D, q.z)));
    D.list.push({ id: Number(id), a: name.join("|"), b: targets.join("|"), c: npcs.join("|"), d: drops.join("|"), z: zones.join("|") });
  }
  // 던전 검색용 이름
  for (const dg of D.d) {
    const names = [qNorm(dg.n), qNorm(dg.e)];
    for (const a of DUNGEON_ALIAS[dg.e] || []) names.push(qNorm(a));
    dg.names = names;
  }
  return D;
}

// ---------- 검색 ----------
function questZone(D, q) {
  if (q.z > 0 && zName(D, q.z)) return q.z;
  const z = firstGiverZone(D, q);
  return z || objectiveZone(D, q) || 0;
}
function searchQuests(D, rawQuery) {
  const tokens = rawQuery.split(/\s+/).map(qNorm).filter(Boolean).slice(0, 5);
  if (!tokens.length) return [];
  const whole = qNorm(rawQuery);
  const res = [];
  for (const r of D.list) {
    let score = 0, ok = true;
    for (const t of tokens) {
      let s = 0;
      if (r.a.includes(t)) s = 100;
      else if (r.b.includes(t)) s = 60;
      else if (r.c.includes(t)) s = 35;
      else if (r.d.includes(t)) s = 25;
      else if (r.z.includes(t)) s = 10;
      if (!s) { ok = false; break; }
      score += s;
    }
    if (!ok) continue;
    if (r.a.includes(whole)) score += 150;
    res.push({ id: r.id, score });
  }
  res.sort((x, y) => y.score - x.score || D.q[x.id].l - D.q[y.id].l);
  return res.slice(0, 100).map((x) => x.id);
}

// ---------- 퀘스트 상세 화면 ----------
function chainPath(D, id) {
  const path = [id];
  const seen = new Set(path);
  for (;;) {
    const q = D.q[path[0]];
    const ps = ((q.p1 || []).concat(q.pg || [])).filter((p) => D.q[p] && D.q[p].h && !seen.has(p));
    if (!ps.length) break;
    path.unshift(ps[0]);
    seen.add(ps[0]);
  }
  return path;
}
function qLevelText(q) {
  return q.v ? "Lv " + q.v : q.l ? "Lv " + q.l + "+" : "";
}

function requirementLines(D, q) {
  const out = [];
  if (q.l) out.push("• 최소 레벨 " + q.l + (q.ml ? " (레벨 " + q.ml + " 이하만 가능)" : ""));
  else if (q.ml) out.push("• 레벨 " + q.ml + " 이하만 가능");
  if (q.c) {
    const names = Object.keys(QCLASS).filter((b) => q.c & Number(b)).map((b) => QCLASS[b]);
    if (names.length && names.length < 9) out.push("• 직업 제한: " + names.join(", "));
  }
  if (q.sk) out.push("• 기술 필요: " + (QSKILL[q.sk[0]] || "전문기술 " + q.sk[0]) + (q.sk[1] ? " " + q.sk[1] : ""));
  if (q.mr) out.push("• 평판 조건이 있어요 (최소 평판 필요)");
  const pre = (q.p1 || []).concat(q.pg || []).filter((p) => D.q[p]);
  if (pre.length) {
    const group = q.pg && q.pg.length > 1;
    out.push("• 먼저 끝내야 하는 퀘스트" + (group ? " (모두 필요)" : "") + ":");
    for (const p of pre.slice(0, 4)) {
      const pq = D.q[p];
      const g = giverList(D, pq, "s")[0];
      out.push(IND + "- " + pq.n + (g ? " ← " + g : ""));
    }
    if (pre.length > 4) out.push(IND + "- 외 " + (pre.length - 4) + "개");
  }
  if (q.x && q.x.length) {
    const ex = q.x.filter((p) => D.q[p]).slice(0, 3).map((p) => D.q[p].n);
    if (ex.length) out.push("• 아래 퀘스트를 먼저 하면 못 받아요: " + ex.join(", "));
  }
  if (q.pa && D.q[q.pa]) out.push("• '" + D.q[q.pa].n + "' 진행 중에 열려요");
  if (q.rs) out.push("• 특정 주문을 알고 있어야 해요");
  if (q.rep) out.push("• 반복 가능 퀘스트");
  return out;
}

function stepLines(D, q) {
  const steps = [];
  const giver = giverList(D, q, "s");
  steps.push("받기: " + (giver.length ? listShort(giver, 3) : q.pa ? "다른 퀘스트를 진행하면 자동으로 열려요" : "시작 정보 없음"));
  const tl = targetLines(D, q);
  const gz = firstGiverZone(D, q);
  const oz = objectiveZone(D, q);
  if (oz && oz !== gz && zName(D, oz)) steps.push("이동: " + zName(D, oz));
  if (tl.length) {
    const shown = tl.slice(0, 5).map((t) => t.t + (t.w ? " [" + t.w + "]" : ""));
    steps.push("목표: " + shown.join(" / ") + (tl.length > 5 ? " 외 " + (tl.length - 5) + "개" : ""));
  } else {
    steps.push("목표: 대화·전달 퀘스트예요" + (q.d ? " (" + qClip(q.d, 60) + ")" : ""));
  }
  const fin = giverList(D, q, "f");
  steps.push("보고: " + (fin.length ? listShort(fin, 3) : "받은 곳에서 바로 완료"));
  return steps.map((s, i) => (i + 1) + ". " + s);
}

function tipLines(id) {
  const t = TIPS.data[String(id)];
  if (!t || !t.tips || !t.tips.length) return ["💬 확인된 팁이 없어요"];
  const out = ["**소환·출현 조건**"];
  for (const x of t.tips) out.push(" · " + x.t + (x.tag ? " [" + x.tag + "]" : ""));
  if (t.src && t.src.length) out.push(IND + "출처: " + t.src.join(", "));
  return out;
}

function nextQuestLines(D, id) {
  const kids = (D.children[id] || []).filter((c) => D.q[c]);
  if (!kids.length) return [];
  const parts = kids.slice(0, 3).map((c) => {
    const g = giverList(D, D.q[c], "s")[0];
    return "'" + D.q[c].n + "'" + (g ? " (" + g + ")" : "");
  });
  return ["**다음 퀘스트**", " · " + parts.join(", ") + (kids.length > 3 ? " 외 " + (kids.length - 3) + "개" : "")];
}

function detailEmbed(D, id) {
  const q = D.q[id];
  const path = chainPath(D, id);
  const lines = [];
  lines.push("**받으려면 필요한 것**");
  lines.push(...requirementLines(D, q));
  if (path.length > 1) {
    const hq = D.q[path[0]];
    const hg = giverList(D, hq, "s")[0];
    lines.push("• 연퀘 " + path.length + "단계째예요. 시작: '" + hq.n + "'" + (hg ? " (" + hg + ")" : ""));
  }
  lines.push("");
  lines.push("**단계 요약**");
  lines.push(...stepLines(D, q));
  const nx = nextQuestLines(D, id);
  if (nx.length) { lines.push(""); lines.push(...nx); }
  lines.push("");
  lines.push(...tipLines(id));
  let desc = lines.join("\n");
  if (desc.length > 3900) desc = desc.slice(0, 3880) + "\n…(길어서 줄였어요)";
  return {
    title: q.n + (qLevelText(q) ? " (" + qLevelText(q) + ")" : ""),
    description: desc,
    color: QUEST_COLOR,
    footer: { text: (q.e ? "영문: " + q.e + " · " : "") + "퀘스트 번호 " + id + " · 출처: 게임 데이터(QuestieDB)" },
  };
}

// ---------- 목록 화면 (검색 결과) ----------
function backButton(label, customId) {
  return { type: 2, style: 2, label, custom_id: customId };
}
function selectRow(customId, placeholder, options) {
  return { type: 1, components: [{ type: 3, custom_id: customId, placeholder, options: options.slice(0, SELECT_MAX) }] };
}
function giverShort(D, q) {
  const g = giverList(D, q, "s");
  return g.length ? qClip(g[0], 90) : "";
}

function zonePrompt(D, rawQuery, ids) {
  const cnt = {};
  for (const id of ids) {
    const z = questZone(D, D.q[id]);
    cnt[z] = (cnt[z] || 0) + 1;
  }
  const zs = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, SELECT_MAX - 1);
  const options = [{ label: "전체 보기 (" + ids.length + "개)", value: "a" }];
  for (const z of zs) options.push({ label: qClip((zName(D, z) || "기타") + " (" + cnt[z] + "개)", 100), value: String(z) });
  return {
    embeds: [{
      title: "'" + qClip(rawQuery, 60) + "' 검색 결과 " + ids.length + "개",
      description: "여러 지역에서 찾았어요. **지금 계신 지역**을 골라 주세요.",
      color: QUEST_COLOR,
    }],
    components: [selectRow("qz:" + rawQuery, "지역을 선택하세요", options)],
  };
}

function questListPayload(D, rawQuery, zoneKey, ids, multiZone) {
  const list = zoneKey === "a" ? ids : ids.filter((id) => String(questZone(D, D.q[id])) === zoneKey);
  if (!list.length) return { embeds: [{ title: "결과가 없어요", description: "그 지역에는 해당 퀘스트가 없어요.", color: QUEST_COLOR }], components: multiZone ? [{ type: 1, components: [backButton("지역 다시 고르기", "qr:" + rawQuery)] }] : [] };
  const shown = list.slice(0, SELECT_MAX);
  const rows = shown.map((id, i) => {
    const q = D.q[id];
    return (i + 1) + ". **" + q.n + "** (" + (qLevelText(q) || "?") + ")" + (giverShort(D, q) ? "\n" + IND + "받는곳: " + giverShort(D, q) : "");
  });
  const zlabel = zoneKey === "a" ? "" : " · " + (zName(D, Number(zoneKey)) || "기타");
  const comps = [selectRow("qq:" + zoneKey + ":" + rawQuery, "자세히 볼 퀘스트를 선택하세요", shown.map((id) => ({ label: qClip("[" + (D.q[id].l || "?") + "] " + D.q[id].n, 100), value: String(id), description: qClip(giverShort(D, D.q[id]), 100) || undefined })))];
  if (multiZone) comps.push({ type: 1, components: [backButton("지역 다시 고르기", "qr:" + rawQuery)] });
  let desc = rows.join("\n");
  if (list.length > shown.length) desc += "\n\n…외 " + (list.length - shown.length) + "개가 더 있어요. 검색어를 더 구체적으로 써 보세요.";
  return {
    embeds: [{ title: "'" + qClip(rawQuery, 50) + "' 검색 결과 " + list.length + "개" + zlabel, description: qClip(desc, 3900), color: QUEST_COLOR }],
    components: comps,
  };
}

function detailPayload(D, id, backId, backLabel) {
  const payload = { embeds: [detailEmbed(D, id)], components: [] };
  if (backId) payload.components.push({ type: 1, components: [backButton(backLabel || "← 목록으로", backId)] });
  return payload;
}

// ---------- /던전 ----------
function targetsInside(D, q, S) {
  const zin = (e) => e && e[1].some((s) => S.has(s[0]));
  for (const c of q.oc || []) if (zin(D.n[c[0]])) return true;
  for (const c of q.ok || []) for (const id of Array.isArray(c[0]) ? c[0] : [c[0]]) if (zin(D.n[id])) return true;
  for (const c of q.oo || []) if (zin(D.o[c[0]])) return true;
  for (const c of q.oi || []) {
    const it = D.i[c[0]];
    if (!it) continue;
    if (it[1].some((n) => zin(D.n[n])) || it[2].some((o) => zin(D.o[o]))) return true;
  }
  if (q.tr && q.tr[1] && q.tr[1].some((t) => S.has(t[0]))) return true;
  return false;
}
function dungeonTask(D, dg, qid) {
  const q = D.q[qid];
  const S = new Set([dg.id].concat(dg.al || []));
  const tl = targetLines(D, q);
  const inside = targetsInside(D, q, S) || S.has(q.z);
  let txt;
  if (tl.length) txt = tl.slice(0, 3).map((t) => t.t).join(", ") + (tl.length > 3 ? " 외" : "");
  else txt = q.d ? qClip(q.d, 45) : "대화·전달";
  return (inside ? "던전 안에서 " : "") + txt;
}
function dungeonPlace(D, dg, g) {
  // g: 받는 곳 / 완료 곳 목록 -> 첫 번째를 짧게, 던전 안이면 "던전 내부"
  if (!g.length) return "—";
  return qClip(g[0], 70);
}
function dungeonEntryText(D, dg, e, num) {
  const head = D.q[e[0]];
  const rel = e[3];
  const first = D.q[rel[0]];
  const k = e[1], n = e[2];
  const lines = [];
  if (n > 1 || rel.length > 1 || rel[0] !== e[0]) {
    lines.push("**" + num + ". " + head.n + "** (연퀘 " + n + "단계" + (e[4] ? ", 갈래 있음" : "") + ")");
    lines.push(IND + "시작: " + dungeonPlace(D, dg, giverList(D, head, "s")));
    if (k > 1) lines.push(IND + "안내: '" + head.n + "'를 받고 던전 퀘스트('" + first.n + "')가 열릴 때까지 쭉 진행하세요. (던전 퀘스트는 " + k + "단계)");
    else lines.push(IND + "던전 할일: " + dungeonTask(D, dg, rel[0]));
  } else {
    lines.push("**" + num + ". " + head.n + "** (" + (qLevelText(head) || "?") + ")");
    lines.push(IND + "받는곳: " + dungeonPlace(D, dg, giverList(D, head, "s")));
    lines.push(IND + "할일: " + dungeonTask(D, dg, e[0]));
    lines.push(IND + "완료: " + dungeonPlace(D, dg, giverList(D, head, "f")));
  }
  return lines.join("\n");
}
function dungeonPages(D, dg) {
  const items = [];
  dg.in.forEach((e, i) => items.push({ sec: "in", e, num: i + 1 }));
  dg.out.forEach((e, i) => items.push({ sec: "out", e, num: i + 1 }));
  const titles = { out: "**▶ 던전 외부에서 받는 퀘스트**", in: "**▶ 던전 내부에서 받는 퀘스트**" };
  // 화면에는 외부 목록을 먼저 보여줌
  items.sort((a, b) => (a.sec === b.sec ? a.num - b.num : a.sec === "out" ? -1 : 1));
  const pages = [];
  let cur = { text: "", items: [] };
  let curSec = "";
  for (const it of items) {
    const block = dungeonEntryText(D, dg, it.e, it.num);
    const headLen = it.sec !== curSec ? titles[it.sec].length + 2 : 0;
    if (cur.text && cur.text.length + headLen + block.length + 2 > PAGE_CHARS) {
      pages.push(cur);
      cur = { text: "", items: [] };
      curSec = "";
    }
    const head2 = it.sec !== curSec ? (cur.text ? "\n" : "") + titles[it.sec] + "\n" : "";
    cur.text += head2 + block + "\n";
    cur.items.push(it);
    curSec = it.sec;
  }
  if (cur.items.length) pages.push(cur);
  return pages;
}
function dungeonPayload(D, dg, page) {
  const total = dg.in.length + dg.out.length;
  const pages = dungeonPages(D, dg);
  page = Math.max(0, Math.min(page, pages.length - 1));
  const head =
    "**" + dg.n + "**에서 수행 가능한 퀘스트는 총 **" + total + "개** 입니다! (호드 기준)\n" +
    "(던전 외부 " + dg.out.length + "개 / 던전 내부 " + dg.in.length + "개)\n" +
    "연퀘는 하나로 세었어요.\n\n";
  const pg = pages[page] || { text: "이 던전에서 찾은 퀘스트가 없어요.", items: [] };
  const comps = [];
  if (pg.items.length) {
    comps.push(selectRow("dq:" + dg.id + ":" + page, "자세히 볼 퀘스트를 선택하세요", pg.items.map((it) => ({
      label: qClip((it.sec === "out" ? "외부 " : "내부 ") + it.num + ". " + D.q[it.e[0]].n, 100),
      value: String(it.e[3][0]),
    }))));
  }
  if (pages.length > 1) {
    comps.push({ type: 1, components: [
      { type: 2, style: 2, label: "◀ 이전", custom_id: "dp:" + dg.id + ":" + (page - 1), disabled: page <= 0 },
      { type: 2, style: 2, label: (page + 1) + " / " + pages.length, custom_id: "dp:noop", disabled: true },
      { type: 2, style: 2, label: "다음 ▶", custom_id: "dp:" + dg.id + ":" + (page + 1), disabled: page >= pages.length - 1 },
    ] });
  }
  return {
    embeds: [{
      title: dg.n + " 퀘스트",
      description: qClip(head + pg.text, 4000),
      color: QUEST_COLOR,
      footer: { text: "출처: 게임 데이터(QuestieDB) · 빠진 퀘스트가 있을 수 있어요" },
    }],
    components: comps,
  };
}
function searchDungeons(D, raw) {
  const t = qNorm(raw);
  if (!t) return [];
  const exact = D.d.filter((dg) => dg.names.some((n) => n === t));
  if (exact.length) return exact;
  return D.d.filter((dg) => dg.names.some((n) => n.includes(t)));
}
function dungeonPickPayload(D, raw, list) {
  return {
    embeds: [{ title: "'" + qClip(raw, 40) + "'에 해당하는 던전이 여러 개예요", description: "아래에서 던전을 골라 주세요.", color: QUEST_COLOR }],
    components: [selectRow("dz:pick", "던전을 선택하세요", list.slice(0, SELECT_MAX).map((dg) => ({ label: qClip(dg.n, 100), value: String(dg.id), description: qClip(dg.e, 100) })))],
  };
}

// ---------- 명령/버튼 처리 ----------
async function handleQuestCommand(env, interaction, cmd, text) {
  let payload;
  try {
    const D = await loadQuestData();
    text = String(text || "").trim().slice(0, 60);
    if (cmd === "던전") {
      const list = searchDungeons(D, text);
      if (!list.length) payload = { content: "'" + text + "' 던전을 찾지 못했어요. 이름을 줄여서 다시 입력해 보세요. (예: /던전 통곡)" };
      else if (list.length === 1) payload = dungeonPayload(D, list[0], 0);
      else payload = dungeonPickPayload(D, text, list);
    } else {
      const ids = searchQuests(D, text);
      if (!ids.length) payload = { content: "'" + text + "' 퀘스트를 찾지 못했어요. 퀘스트 이름, 몹 이름, NPC 이름, 지역 이름 중 하나로 짧게 입력해 보세요." };
      else if (ids.length === 1) payload = detailPayload(D, ids[0]);
      else {
        const zones = new Set(ids.map((id) => questZone(D, D.q[id])));
        payload = zones.size >= 2 ? zonePrompt(D, text, ids) : questListPayload(D, text, "a", ids, false);
      }
    }
  } catch (e) {
    console.log("퀘스트 검색 오류:", String(e));
    payload = { content: "퀘스트 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  const msg = await sendResult(env, interaction, payload);
  await scheduleDelete(env, msg);
}

// 선택 메뉴 / 버튼 (같은 메시지를 바꿔 줌)
async function handleQuestComponent(env, interaction) {
  try {
    const D = await loadQuestData();
    const id = interaction.data.custom_id;
    const values = interaction.data.values || [];
    const parts = id.split(":");
    const kind = parts[0];
    let payload = null;
    if (kind === "qz") {
      const rawQuery = parts.slice(1).join(":");
      const ids = searchQuests(D, rawQuery);
      payload = questListPayload(D, rawQuery, values[0] || "a", ids, true);
    } else if (kind === "qr") {
      const rawQuery = parts.slice(1).join(":");
      payload = zonePrompt(D, rawQuery, searchQuests(D, rawQuery));
    } else if (kind === "qq") {
      const zoneKey = parts[1];
      const rawQuery = parts.slice(2).join(":");
      const qid = values[0];
      if (D.q[qid]) {
        payload = detailPayload(D, qid, "qb:" + zoneKey + ":" + rawQuery, "← 목록으로");
      }
    } else if (kind === "qb") {
      const zoneKey = parts[1];
      const rawQuery = parts.slice(2).join(":");
      const ids = searchQuests(D, rawQuery);
      const multi = new Set(ids.map((i) => questZone(D, D.q[i]))).size >= 2;
      payload = questListPayload(D, rawQuery, zoneKey, ids, multi);
    } else if (kind === "dz") {
      const dg = D.d.find((x) => String(x.id) === values[0]);
      if (dg) payload = dungeonPayload(D, dg, 0);
    } else if (kind === "dp") {
      const dg = D.d.find((x) => String(x.id) === parts[1]);
      if (dg) payload = dungeonPayload(D, dg, Number(parts[2]) || 0);
    } else if (kind === "dq") {
      const qid = values[0];
      if (D.q[qid]) payload = detailPayload(D, qid, "db:" + parts[1] + ":" + parts[2], "← 던전 목록으로");
    } else if (kind === "db") {
      const dg = D.d.find((x) => String(x.id) === parts[1]);
      if (dg) payload = dungeonPayload(D, dg, Number(parts[2]) || 0);
    }
    if (!payload) return;
    const msg = await sendResult(env, interaction, payload);
    await scheduleDelete(env, msg);
  } catch (e) {
    console.log("퀘스트 버튼 오류:", String(e));
  }
}
