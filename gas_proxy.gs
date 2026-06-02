// Google Apps Script: Proxy Directions API
// Cara pakai:
// 1. Buat proyek baru di script.google.com
// 2. Tempelkan kode ini ke file Code.gs
// 3. Set Script Properties: GMAPS_API_KEY = <YOUR_SERVER_SIDE_KEY>
//    (di Apps Script: Project Settings -> Script properties)
// 4. Deploy -> New deployment -> Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 5. Salin URL Web App dan masukkan ke `GAS_API_URL` di config.js

function doPost(e) {
  try {
    var body =
      e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    var action = body.action || body.actionName || "";
    if (action === "directions") {
      var origin = body.origin || (body.data && body.data.origin) || "";
      var destination =
        body.destination || (body.data && body.data.destination) || "";
      if (!origin || !destination)
        return jsonOut({
          status: "error",
          message: "origin/destination required",
        });
      var key =
        PropertiesService.getScriptProperties().getProperty("GMAPS_API_KEY");
      if (!key)
        return jsonOut({
          status: "error",
          message: "GMAPS_API_KEY not configured on server",
        });
      var url =
        "https://maps.googleapis.com/maps/api/directions/json?origin=" +
        encodeURIComponent(origin) +
        "&destination=" +
        encodeURIComponent(destination) +
        "&mode=driving&key=" +
        key;
      var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      var code = resp.getResponseCode();
      var txt = resp.getContentText();
      var data = {};
      try {
        data = JSON.parse(txt);
      } catch (err) {
        data = { raw: txt };
      }
      if (code !== 200 || !data || data.status !== "OK") {
        return jsonOut({
          status: "error",
          message: data.status || "HTTP " + code,
          raw: data,
        });
      }
      var leg = data.routes[0].legs[0];
      var distance_m =
        leg.distance && leg.distance.value ? leg.distance.value : null;
      var duration_s =
        leg.duration && leg.duration.value ? leg.duration.value : null;
      var distance_km =
        distance_m != null ? Math.round((distance_m / 1000) * 10) / 10 : null;
      var duration_text =
        leg.duration && leg.duration.text ? leg.duration.text : null;
      return jsonOut({
        status: "success",
        distance_km: distance_km,
        duration_text: duration_text,
        raw: data,
      });
    }
    return jsonOut({ status: "error", message: "Unrecognized action" });
  } catch (err) {
    return jsonOut({ status: "error", message: err.message, stack: err.stack });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
