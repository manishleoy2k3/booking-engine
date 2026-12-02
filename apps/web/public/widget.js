(function () {
  var container = document.getElementById("hotelflow-widget");
  if (!container) return;

  var propertySlug = container.getAttribute("data-property");
  if (!propertySlug) return;

  var baseUrl =
    container.getAttribute("data-base-url") ||
    (document.currentScript && new URL(document.currentScript.src).origin) ||
    window.location.origin;

  var iframe = document.createElement("iframe");
  iframe.src = baseUrl + "/book/" + encodeURIComponent(propertySlug);
  iframe.style.width = "100%";
  iframe.style.minHeight = "680px";
  iframe.style.border = "0";
  iframe.style.borderRadius = "12px";
  iframe.setAttribute("title", "Hotel Booking Engine");
  iframe.setAttribute("loading", "lazy");

  container.innerHTML = "";
  container.appendChild(iframe);
})();
