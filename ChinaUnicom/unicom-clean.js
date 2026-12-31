/*
 * 中国联通轻量净化脚本（Surge）
 * 仅处理首页营销内容与推广导航，不涉及签到、账号抓取或设置面板。
 */

function parseJSON(text) {
  try { return JSON.parse(text); } catch (_) { return null; }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cleanIndexConfig(data) {
  if (!isObject(data) || !isObject(data.data)) return false;
  const d = data.data;

  // 首页顶部仅保留首页入口，关闭附近/闪送等营销入口。
  d.indexHeadTabOpenFlag = false;
  if (isObject(d.indexHeadTab) && Array.isArray(d.indexHeadTab.tabCfgArray)) {
    d.indexHeadTab.tabCfgArray = d.indexHeadTab.tabCfgArray.filter(
      item => isObject(item) && item.title === "首页"
    );
  }

  // 隐藏首页购物/营销频道栏。
  d.indexSelectedTabOpenFlag = false;
  if (isObject(d.indexSelectedTab)) {
    d.indexSelectedTab.tabCfgArray = [];
  }

  return true;
}

function cleanHomeFusion(data) {
  if (!isObject(data)) return false;
  let changed = false;

  const background = data["HomeFusion.backGroundQuery"];
  if (isObject(background) && Array.isArray(background.result)) {
    background.result = [];
    changed = true;
  }

  const floating = data["HomeFusion.fuchuangAdv_A8"];
  if (isObject(floating) && Array.isArray(floating.advCntList)) {
    floating.advCntList = [];
    changed = true;
  }

  const bottom = data["HomeFusion.bottomLabel"];
  if (isObject(bottom)) {
    // 去掉商城、权益等推广型底部入口，保留其余基础导航。
    if ("bottomMallKey" in bottom) {
      bottom.bottomMallKey = { isLoad: "0", linkUrl: "", miniProgramUrl: "", bottomPicInfoVo: [] };
      changed = true;
    }
    if ("bottomWealthKey" in bottom) {
      bottom.bottomWealthKey = { isLoad: "0", linkUrl: "", miniProgramUrl: "", bottomPicInfoVo: [] };
      changed = true;
    }
  }

  return changed;
}

function cleanNavHome(data) {
  if (!isObject(data) || !isObject(data.datas)) return false;
  const items = data.datas.homeTopMenuItems;
  if (!Array.isArray(items)) return false;

  const filtered = items.filter(item => {
    if (!isObject(item)) return false;
    const name = String(item.menuName || "").trim();
    return !["通通", "签到", "客服"].includes(name);
  });

  if (filtered.length === items.length) return false;
  data.datas.homeTopMenuItems = filtered;
  return true;
}

function cleanEmptyPromoList(data) {
  if (!isObject(data)) return false;
  let changed = false;
  if (isObject(data.data)) {
    const d = data.data;
    ["central", "top", "listOMOInfo", "topList", "bottomList"].forEach(key => {
      if (Array.isArray(d[key])) {
        d[key] = [];
        changed = true;
      }
    });
    ["carouselFlag", "fallbackShowFlag", "homeShowFlag", "myShowFlag", "searchShowFlag"].forEach(key => {
      if (key in d) {
        d[key] = false;
        changed = true;
      }
    });
  }
  if (Array.isArray(data.data)) {
    data.data = [];
    changed = true;
  }
  return changed;
}


function cleanAccountList(data) {
  if (!isObject(data) || !isObject(data.adv) || !isObject(data.adv.startup_adv)) return false;
  const startup = data.adv.startup_adv;
  let changed = false;
  if (Array.isArray(startup.advCntList)) { startup.advCntList = []; changed = true; }
  if (startup.qkActId) { startup.qkActId = ""; changed = true; }
  return changed;
}

function cleanClientConfig(data) {
  if (!isObject(data) || typeof data.DTO !== "string") return false;
  const dto = parseJSON(data.DTO);
  if (!isObject(dto)) return false;
  dto.tencentAdvertFlag = "0";
  dto.adMaxTime = "0";
  dto.homePopUpUrl = "";
  dto.dailyLotteryIsShow = "0";
  data.DTO = JSON.stringify(dto);
  return true;
}

function cleanMyPageHtml(html) {
  if (typeof html !== "string" || !html) return null;
  const snippet = '<style id="unicom-my-clean">.unicom-hide-promo{display:none!important}</style>' +
    '<script>(function(){' +
    'function sweep(){var root=document.querySelector(".mypage");if(!root)return;' +
    'Array.prototype.slice.call(root.children||[]).forEach(function(el){' +
    'if(!el||el.id==="myPackage"||el.classList.contains("allbox"))return;' +
    'var t=(el.innerText||el.textContent||"").replace(/\s+/g,"");' +
    'if(/加赠至|爱奇艺|腾讯VIP|B站|任你选/.test(t)||/我的设备|换机享补贴/.test(t)||' +
    '/我的钱包|话费优惠|话费立减|借钱/.test(t)||' +
    '/享数码好物|手机特惠|至高享千元|流量特惠|1元1GB|宽带办理|选靓号/.test(t)||' +
    '/可用积分|积分兑好物|积分当钱花/.test(t)||/我的彩铃|更多精彩/.test(t)){' +
    'el.classList.add("unicom-hide-promo");}});}' +
    'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sweep);else sweep();' +
    'var mo=new MutationObserver(sweep);mo.observe(document.documentElement,{childList:true,subtree:true});' +
    'setTimeout(sweep,300);setTimeout(sweep,1000);setTimeout(sweep,2500);})();</script>';
  const lower = html.toLowerCase();
  const headEnd = lower.indexOf("</head>");
  return headEnd >= 0 ? html.slice(0, headEnd) + snippet + html.slice(headEnd) : snippet + html;
}
(function main() {
  const url = ($request && $request.url) || "";
  const body = ($response && $response.body) || "";
  if (!url || !body) return $done({});


  // 我的页面：保留套餐与基础业务入口，隐藏营销横幅、设备推荐、钱包借贷、推广宫格及积分推荐。
  if (url.indexOf("https://img.client.10010.com/myinfo12/index.html") === 0) {
    const html = cleanMyPageHtml(body);
    return html ? $done({ body: html }) : $done({});
  }

  // 开屏广告数据：清空启动广告列表与开屏配置。
  if (/\\/mobileService\\/customer\\/accountListData\\.htm(?:\\?|$)/i.test(url)) {
    const data = parseJSON(body);
    if (data && cleanAccountList(data)) return $done({ body: JSON.stringify(data) });
    return $done({});
  }
  if (/\\/mobileService\\/customer\\/getclientconfig\\.htm(?:\\?|$)/i.test(url)) {
    const data = parseJSON(body);
    if (data && cleanClientConfig(data)) return $done({ body: JSON.stringify(data) });
    return $done({});
  }

  // 活动弹窗接口：返回空结果。
  if (/\/mobileService\/activity\/homePopUpActivityNew\.htm(?:\?|$)/i.test(url)) {
    return $done({ body: JSON.stringify({ status: "9999", msg: "", data: null }) });
  }
  if (/\/activityRecharge\d*\/pop\/queryPopInfo(?:\?|$)/i.test(url)) {
    return $done({ body: JSON.stringify({ code: "0201", desc: "" }) });
  }

  const data = parseJSON(body);
  if (!data) return $done({});

  let changed = false;
  if (/\/clientIndex\/api\/v1\/index\/queryIndexCfig(?:\/|\?|$)/i.test(url)) {
    changed = cleanIndexConfig(data);
  } else if (/\/clientIndex\/homefusion\/fuInter(?:\?|$)/i.test(url)) {
    changed = cleanHomeFusion(data);
  } else if (/\/clientIndex\/v1\/api\/navHome(?:\?|$)/i.test(url)) {
    changed = cleanNavHome(data);
  } else if (/\/clientIndex\/api\/v1\/index\/(queryIndexExclusiveOffers|queryOMO|queryIndexWaterfall)(?:\/|\?|$)/i.test(url)) {
    changed = cleanEmptyPromoList(data);
    if (!changed) {
      data.data = null;
      changed = true;
    }
  } else if (/\/clientIndex\/v1\/api\/query517Active(?:\?|$)/i.test(url)) {
    changed = cleanEmptyPromoList(data);
  } else if (/\/mobileserviceNine\/api\/v1\/homeService\/getServiceHomeMarketingBits(?:\?|$)/i.test(url)) {
    if (isObject(data.data)) {
      data.data.hiddenTop = true;
      data.data.hiddenBottom = true;
      data.data.topList = [];
      data.data.bottomList = [];
      changed = true;
    }
  } else if (/\/getDataFromService\?.*methodType=topAdGet/i.test(url)) {
    if (Array.isArray(data.data)) {
      data.data = [];
      changed = true;
    }
  }

  return changed ? $done({ body: JSON.stringify(data) }) : $done({});
})();
