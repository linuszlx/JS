/*
 * China Unicom lightweight cleanup for Surge
 * Adapted from the public interface-cleaning approach of Tag36.
 * No sign-in automation, account capture, settings panel or image replacement.
 */

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseJSON(text) {
  try { return JSON.parse(text); } catch (_) { return null; }
}

function injectMyPageCleanup(html) {
  if (typeof html !== "string" || !html) return null;

  const style = '<style id="unicom-clean-my-style">' +
    '.unicom-clean-hide{display:none!important}' +
    '.mypage>:not(#myPackage):not(.allbox):not([data-unicom-keep]){display:none!important}' +
    '</style>';

  const script = '<script>(function(){' +
    'function sweep(){' +
      'var root=document.querySelector(".mypage");if(!root)return;' +
      'var children=Array.prototype.slice.call(root.children||[]);' +
      'children.forEach(function(el){' +
        'if(!el||el.id==="myPackage"||(el.classList&&el.classList.contains("allbox")))return;' +
        'var text=(el.innerText||el.textContent||"").replace(/\\s+/g,"");' +
        'if(text.indexOf("我的订单")>=0){el.setAttribute("data-unicom-keep","1");' +
          'var nodes=el.querySelectorAll("div,span,a,p");' +
          'for(var i=0;i<nodes.length;i++){' +
            'var t=(nodes[i].textContent||"").replace(/\\s+/g,"");' +
            'if(/^(领话费|领会员|领福利|送会员|送话费|话费券|优惠券|特惠套餐)>?$/.test(t))nodes[i].classList.add("unicom-clean-hide");' +
          '}' +
        '}' +
      '});' +
    '}' +
    'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sweep);else sweep();' +
    'var observer=new MutationObserver(sweep);' +
    'observer.observe(document.documentElement,{childList:true,subtree:true});' +
    'setTimeout(sweep,300);setTimeout(sweep,1000);setTimeout(sweep,2500);' +
  '})();</script>';

  const snippet = style + script;
  const lower = html.toLowerCase();
  const index = lower.indexOf("</head>");
  return index >= 0 ? html.slice(0, index) + snippet + html.slice(index) : snippet + html;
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
  dto.woKouLingOpen = "0";
  data.DTO = JSON.stringify(dto);
  return true;
}

function cleanIndexConfig(data) {
  if (!isObject(data) || !isObject(data.data)) return false;
  const d = data.data;
  data.cacheTime = "0";
  d.kaiPingShowFlag = "0";
  d.blackBarOpenFlag = false;
  d.blackBarUrl = "";
  d.badgeText = "";
  d.signImg = "";
  d.signedImg = "";
  d.signDiffImg = "";
  d.signUrl = "";

  if (isObject(d.indexHeadTab)) {
    d.indexHeadTab.img = "";
    if (Array.isArray(d.indexHeadTab.tabCfgArray)) {
      d.indexHeadTab.tabCfgArray = d.indexHeadTab.tabCfgArray.filter(
        item => isObject(item) && item.title === "首页"
      );
    }
  }
  d.indexHeadTabOpenFlag = false;

  if (isObject(d.indexSelectedTab)) d.indexSelectedTab.tabCfgArray = [];
  d.indexSelectedTabOpenFlag = false;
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
    // Match Tag36: replace Benefits with the official Unicom customer-service mini program.
    bottom.bottomWealthKey = {
      bottomStartTime: "2025-01-01 00:00:00",
      bottomEndTime: "2035-12-31 23:59:59",
      isLoad: "1",
      linkUrl: "https://edop_unicom?appid=edop_unicom_3652df63&publishType=2&path=index.html",
      miniProgramUrl: "https://edop_unicom?appid=edop_unicom_3652df63&publishType=2&path=index.html",
      pageType: "2",
      bottomPicInfoVo: [
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_kefu_unsel.png?v=2",
          indexType: "0",
          title: "通通客服",
          typeName: "点击前"
        },
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_kefu_sel.png?v=2",
          indexType: "1",
          title: "通通客服",
          typeName: "点击后"
        }
      ]
    };
    changed = true;
  }
  return changed;
}

function cleanNavHome(data) {
  if (!isObject(data) || !isObject(data.datas) || !Array.isArray(data.datas.homeTopMenuItems)) return false;
  const old = data.datas.homeTopMenuItems;
  data.datas.homeTopMenuItems = old.filter(item => {
    if (!isObject(item)) return false;
    const name = String(item.menuName || "").trim();
    return name !== "通通" && name !== "签到" && name !== "客服";
  });
  return data.datas.homeTopMenuItems.length !== old.length;
}

function cleanPromoResponse(data, kind) {
  if (!isObject(data)) return false;
  data.cacheTime = "0";
  if (kind === "exclusive" || kind === "waterfall") {
    data.respCode = "9999";
    data.respMessage = "";
    data.data = null;
    return true;
  }
  const d = data.data;
  if (!isObject(d)) return false;
  if (kind === "omo") {
    d.omoOpenFlag = "0";
    d.omoStarRateOpenFlag = false;
    d.useNewGoodsFlag = false;
    d.queryOMOHotRecommendDataFlag = false;
    d.deviceBlackShowFlag = false;
    d.listOMOInfo = [];
  } else if (kind === "activity") {
    d.carouselFlag = false;
    d.fallbackShowFlag = false;
    d.homeShowFlag = false;
    d.myShowFlag = false;
    d.searchShowFlag = false;
    d.central = [];
    d.top = [];
  }
  return true;
}

function cleanServiceMarketing(data) {
  if (!isObject(data) || !isObject(data.data)) return false;
  data.data.hiddenTop = true;
  data.data.hiddenBottom = true;
  data.data.topList = [];
  data.data.bottomList = [];
  return true;
}

(function main() {
  const url = ($request && $request.url) || "";
  const body = ($response && $response.body) || "";
  if (!url || !body) return $done({});

  if (url.indexOf("https://img.client.10010.com/myinfo12/index.html") === 0) {
    const html = injectMyPageCleanup(body);
    return html ? $done({ body: html }) : $done({});
  }

  let data = null;
  let changed = false;

  if (url.indexOf("/mobileService/customer/accountListData.htm") >= 0) {
    data = parseJSON(body);
    changed = cleanAccountList(data);
  } else if (url.indexOf("/mobileService/customer/getclientconfig.htm") >= 0) {
    data = parseJSON(body);
    changed = cleanClientConfig(data);
  } else if (url.indexOf("/mobileService/activity/homePopUpActivityNew.htm") >= 0) {
    return $done({ body: JSON.stringify({ status: "9999", msg: "", data: null }) });
  } else if (url.indexOf("/activityRecharge2026/pop/queryPopInfo") >= 0) {
    return $done({ body: JSON.stringify({ code: "0201", desc: "" }) });
  } else {
    data = parseJSON(body);
    if (!data) return $done({});

    if (url.indexOf("/clientIndex/api/v1/index/queryIndexCfig") >= 0) {
      changed = cleanIndexConfig(data);
    } else if (url.indexOf("/clientIndex/homefusion/fuInter") >= 0) {
      changed = cleanHomeFusion(data);
    } else if (url.indexOf("/clientIndex/v1/api/navHome") >= 0) {
      changed = cleanNavHome(data);
    } else if (url.indexOf("/clientIndex/api/v1/index/queryIndexExclusiveOffers") >= 0) {
      changed = cleanPromoResponse(data, "exclusive");
    } else if (url.indexOf("/clientIndex/api/v1/index/queryOMO") >= 0) {
      changed = cleanPromoResponse(data, "omo");
    } else if (url.indexOf("/clientIndex/api/v1/index/queryIndexWaterfall") >= 0) {
      changed = cleanPromoResponse(data, "waterfall");
    } else if (url.indexOf("/clientIndex/v1/api/query517Active") >= 0) {
      changed = cleanPromoResponse(data, "activity");
    } else if (url.indexOf("/mobileserviceNine/api/v1/homeService/getServiceHomeMarketingBits") >= 0) {
      changed = cleanServiceMarketing(data);
    } else if (url.indexOf("methodType=topAdGet") >= 0 && Array.isArray(data.data)) {
      data.data = [];
      changed = true;
    }
  }

  return changed ? $done({ body: JSON.stringify(data) }) : $done({});
})();
