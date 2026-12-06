(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var renderer, scene, camera, canvas, wrapEl, benchSlab;
  var benchGroup, cablesGroup;
  var beads = [], calloutAnchors = [];
  var animRefs = { spinners: [], blinkers: [], lerps: [], pulses: [] };
  var lerpState = {};
  var screwMap = {};
  var screwMeshes = {};
  var cableEntries = {};
  var labelsVisible = true;
  var wireMode = false;
  var activeCableCode = 'L';
  var selectedTerminal = null;
  var customWires = [];
  var currentLessonSlug = '';

  var camYaw = 0.36, camPitch = 0.44, camDist = 7.8;
  var panOffset, dragButton;
  var worldPerPixel;
  var detailTargets = {}, detailCables = [], detailId = null;
  var dragPointer = null, movedPx = 0, lastX = 0, lastY = 0;
  var raycaster, mouse;
  var onInteractCb = null;
  var onInspectCb = null;
  var onWireEventCb = null;

  function init(canvasEl, wrap, callbacks) {
    canvas = canvasEl;
    wrapEl = wrap;
    onInteractCb = callbacks && callbacks.onInteract;
    onInspectCb = callbacks && callbacks.onInspect;
    onWireEventCb = callbacks && callbacks.onWireConnect;

    if (!window.THREE) {
      showFallback('Three.js chưa được tải. Vui lòng kiểm tra vendor/three.min.js.');
      return false;
    }

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) {
      showFallback('Trình duyệt không hỗ trợ WebGL. Đang dùng sơ đồ 2D đồng bộ.');
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
    panOffset = new THREE.Vector3();
    updateCamera();

    var hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.98);
    scene.add(hemi);
    var dir = new THREE.DirectionalLight(0xffffff, 0.88);
    dir.position.set(4.5, 7.5, 5.5);
    scene.add(dir);

    // Workbench slab (matching howitswired.org wooden/beige mockup slab)
    var slabGeo = new THREE.BoxGeometry(7.8, 0.24, 4.2);
    var slabMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78, metalness: 0.05 });
    var slab = new THREE.Mesh(slabGeo, slabMat);
    benchSlab = slab;
    slab.position.y = -0.12;
    slab.add(new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo, 20), new THREE.LineBasicMaterial({ color: 0x475569 })));
    scene.add(slab);

    benchGroup = new THREE.Group();
    cablesGroup = new THREE.Group();
    scene.add(benchGroup);
    scene.add(cablesGroup);

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    bindEvents();
    if (window.ResizeObserver && wrapEl) {
      new ResizeObserver(resize).observe(wrapEl);
    }
    resize();
    animate();
    return true;
  }

  function showFallback(msg) {
    var fb = document.getElementById('stage-fallback-msg');
    if (fb) { fb.hidden = false; fb.textContent = msg; }
  }

  function updateCamera() {
    if (!camera) return;
    var isPbl = currentLessonSlug === 'light-a-lamp';
    var isDetector = currentLessonSlug === 'smoke-co-sensor' || currentLessonSlug === 'zam-conventional';
    var detail = detailTargets[detailId];
    var overview = Math.max(0, Math.min(1, (camDist - 3.5) / 4.3));
    var distance = isPbl && !detail ? camDist * (1 + overview * Math.max(0.18, 1.23 / camera.aspect - 1)) : camDist;
    if (isDetector) distance *= 1 + overview * Math.max(0.17, 1.25 / camera.aspect - 1);
    var x = distance * Math.sin(camYaw) * Math.cos(camPitch);
    var y = distance * Math.sin(camPitch);
    var z = distance * Math.cos(camYaw) * Math.cos(camPitch);
    var center = detail ? detail.center.clone() : new THREE.Vector3(isPbl ? 1.86 * (1 - overview) : isDetector ? 0.25 : 0, isDetector ? 1.26 : 0.95, 0);
    center.add(panOffset);
    camera.position.set(x, y, z).add(center);
    camera.lookAt(center);
    worldPerPixel = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.max(1, canvas.clientHeight);
  }

  function bindEvents() {
    canvas.addEventListener('pointerdown', function (e) {
      if (dragPointer !== null || (e.button !== 0 && e.button !== 1)) return;
      if (e.button === 1) e.preventDefault();
      dragButton = e.button;
      dragPointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      movedPx = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerId !== dragPointer) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      movedPx += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX;
      lastY = e.clientY;
      if (dragButton === 1) {
        var right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        var up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        panOffset.addScaledVector(right, -dx * worldPerPixel);
        panOffset.addScaledVector(up, dy * worldPerPixel);
      } else {
        camYaw -= dx * 0.0075;
        camPitch = Math.max(-1.48, Math.min(1.48, camPitch + dy * 0.0065));
      }
      updateCamera();
    });
    canvas.addEventListener('lostpointercapture', function (e) {
      if (e.pointerId === dragPointer) dragPointer = null;
    });

    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 1) e.preventDefault();
    });
    canvas.addEventListener('auxclick', function (e) {
      if (e.button === 1) e.preventDefault();
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      camDist = Math.max(1.2, Math.min(16, camDist * Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * (e.deltaMode === 1 ? 0.027 : 0.0015))))));
      updateCamera();
    }, { passive: false });

    canvas.addEventListener('click', function (e) {
      if (movedPx > 6 || !raycaster || !camera || !benchGroup) return;
      var rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      var hits = raycaster.intersectObjects(benchGroup.children, true);
      for (var i = 0; i < hits.length; i++) {
        var cur = hits[i].object;
        if (!cur.isMesh) continue;
        while (cur && cur !== benchGroup) {
          if (wireMode && cur.userData && cur.userData.terminalKey) {
            handleTerminalClick(cur.userData.terminalKey);
            return;
          }
          if (cur.userData.inspect && detailTargets[cur.userData.inspect]) {
            inspectPart(cur.userData.inspect);
            return;
          }
          if (cur.userData && cur.userData.clickAction && onInteractCb) {
            onInteractCb(cur.userData.clickAction);
            return;
          }
          cur = cur.parent;
        }
      }
    });

    window.addEventListener('resize', resize);
  }

  function highlightSelectedScrew() {
    Object.keys(screwMeshes).forEach(function (k) {
      var m = screwMeshes[k];
      if (!m || !m.material) return;
      if (selectedTerminal === k) {
        m.material.emissive = new THREE.Color(0x38bdf8);
        m.material.emissiveIntensity = 1.4;
      } else {
        m.material.emissive = new THREE.Color(0x000000);
        m.material.emissiveIntensity = 0;
      }
    });
  }

  function handleTerminalClick(termKey) {
    if (!selectedTerminal) {
      selectedTerminal = termKey;
      highlightSelectedScrew();
      if (onWireEventCb) onWireEventCb('selected', termKey);
      return;
    }
    if (selectedTerminal === termKey) {
      selectedTerminal = null;
      highlightSelectedScrew();
      if (onWireEventCb) onWireEventCb('cleared');
      return;
    }
    var fromKey = selectedTerminal;
    selectedTerminal = null;
    highlightSelectedScrew();

    // Prevent exact duplicate wire
    var dup = customWires.some(function (w) {
      return (w.from === fromKey && w.to === termKey) || (w.from === termKey && w.to === fromKey);
    });
    if (!dup) {
      customWires.push({
        id: 'cw_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        from: fromKey,
        to: termKey,
        code: activeCableCode
      });
    }
    if (onWireEventCb) onWireEventCb('connected', fromKey + ' ↔ ' + termKey, activeCableCode);
  }

  function resize() {
    if (!renderer || !wrapEl) return;
    var w = wrapEl.clientWidth || 720;
    var h = wrapEl.clientHeight || 460;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updateCamera();
  }

  function disposeGroup(grp) {
    if (!grp) return;
    while (grp.children.length) {
      var ch = grp.children[0];
      grp.remove(ch);
      ch.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(function (m) {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
    }
  }

  function placeSignal(marker, curve, t, direction) {
    marker.position.copy(curve.getPointAt(t));
    if (direction) {
      var axis = curve.getTangentAt(t).multiplyScalar(direction);
      marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    }
  }

  function roundedRoute(points) {
    var path = new THREE.CurvePath();
    var clean = points.filter(function (point, i) {
      return !i || point.distanceToSquared(points[i - 1]) > 0.000001;
    });
    var last = clean[0];
    for (var i = 1; i < clean.length - 1; i++) {
      var corner = clean[i];
      var before = clean[i - 1], after = clean[i + 1];
      var r = Math.min(0.042, corner.distanceTo(before) / 2, corner.distanceTo(after) / 2);
      var entry = corner.clone().lerp(before, r / corner.distanceTo(before));
      var exit = corner.clone().lerp(after, r / corner.distanceTo(after));
      path.add(new THREE.LineCurve3(last, entry));
      path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
      last = exit;
    }
    if (last.distanceToSquared(clean[clean.length - 1]) > 0.000001) {
      path.add(new THREE.LineCurve3(last, clean[clean.length - 1]));
    }
    return path;
  }

  function shutterRoute(start, end, connection, index) {
    if (!start || !end) return null;
    var z = 0.17 + (index % 4) * 0.034;
    var points = [start, new THREE.Vector3(start.x, start.y, z)];
    if (connection.branch === 'extension') {
      var above = Math.max(start.y, end.y) + (connection.pole ? 0.31 : 0.38);
      points.push(new THREE.Vector3(start.x - 0.04, start.y, z), new THREE.Vector3(start.x - 0.04, above, z),
        new THREE.Vector3(end.x - 0.04, above, z), new THREE.Vector3(end.x - 0.04, end.y, z));
    } else if (connection.branch === 'feedback' && connection.to.startsWith('IO:')) {
      var y = 0.025 + (index % 2) * 0.054;
      var ioX = end.x - 0.13 - (index % 2) * 0.08;
      points.push(new THREE.Vector3(start.x, y, z),
        new THREE.Vector3(ioX, y, z), new THREE.Vector3(ioX, end.y, z));
    } else if (connection.from.startsWith('IO:') && connection.to.startsWith('MM:')) {
      var ioLane = -1.42 - (index % 2) * 0.075;
      points.push(new THREE.Vector3(ioLane, start.y, z), new THREE.Vector3(ioLane, end.y, z));
    } else if (connection.branch === 'zone' && connection.from.indexOf('MM:') === 0) {
      var lowerY = 0.09 + (index % 2) * 0.09;
      points.push(new THREE.Vector3(start.x, lowerY, z), new THREE.Vector3(end.x, lowerY, z));
    } else if (connection.to.startsWith('EOL33:')) {
      var negative = connection.to.endsWith(':B');
      var lane = 0.63 + (negative ? 0.08 : 0);
      var entry = end.y + (negative ? -0.06 : 0.08);
      points.push(new THREE.Vector3(lane, start.y, z), new THREE.Vector3(lane, entry, z),
        new THREE.Vector3(end.x, entry, z));
    } else {
      var x = (start.x + end.x) / 2 + ((index % 2) - 0.5) * 0.08;
      if (Math.abs(start.x - end.x) < 0.10) x = Math.max(start.x, end.x) + 0.09;
      points.push(new THREE.Vector3(x, start.y, z), new THREE.Vector3(x, end.y, z));
    }
    points.push(new THREE.Vector3(end.x, end.y, z), end);
    return points;
  }

  function detectorRoute(start, end, connection, index) {
    if (!start || !end) return null;
    var a = connection.from.split(':')[0];
    var b = connection.to.split(':')[0];
    var off = /[-]|:2$|:4$|:8$|:C[12]$|:B$/.test(connection.to) ? 0.063 : 0;
    // Each lead has a distinct depth, grouped by circuit so a projected crossing is an overpass.
    var layer = [0, 2, 4, 6, 8, 14, 10, 12, 16, 18, 20, 22, 24][index % 13] + (Math.floor(index / 13) % 2);
    var z = -0.255 + layer * 0.030;

    var points = [start];
    function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
    point(start.x, start.y);
    if (a === 'FACP' || b === 'FACP') {
      var middle = -1.92 + (index % 8) * 0.046;
      point(middle, start.y);
      point(middle, end.y);
    } else if (a === 'DOM' && b === 'ADDR1') {
      point(-0.86 + off, start.y);
      point(-0.86 + off, end.y - 0.095 - off);
      point(end.x, end.y - 0.095 - off);
    } else if (a === 'ADDR1' && b === 'ADDR2') {
      point(start.x, 1.61 - off);
      point(end.x, 1.61 - off);
    } else if (a === 'ADDR2' && b === 'MM') {
      point(start.x, 1.39 - off);
      point(-1.03 + off, 1.39 - off);
      point(-1.03 + off, end.y);
    } else if (a === 'MM' && b === 'DOM') {
      point(-1.11 + off, start.y);
      point(-1.11 + off, end.y);
    } else if (a === 'DOM' && b === 'ADDR2') {
      point(-0.93 + off, start.y);
      point(-0.93 + off, 1.23 - off);
      point(end.x, 1.23 - off);
    } else if (a === 'DOM' && b === 'MM') {
      var lane = -1.03 + (index % 4) * 0.045;
      point(lane, start.y);
      point(lane, end.y);
    } else if (connection.code === 'L1') {
      var level = a === 'MM' ? 0.38 : 0.26;
      point(start.x, level - off);
      point(end.x, level - off);
    } else {
      var x = (start.x + end.x) / 2 + off;
      point(x, start.y);
      point(x, end.y);
    }
    point(end.x, end.y);
    points.push(end);
    return points;
  }

  function addCable3D(p1, p2, colorHex, energized, indexOffset, options) {
    if (!p1 || !p2 || p1.distanceToSquared(p2) < 1e-10) return;
    options = options || {};
    var sag = 0.12 + ((indexOffset || 0) % 4) * 0.05;
    var zLift = Math.max(p1.z, p2.z) + 0.34 + ((indexOffset || 0) % 3) * 0.06;
    var mid = new THREE.Vector3((p1.x + p2.x) * 0.5, Math.max(0.14, (p1.y + p2.y) * 0.45 - sag), zLift);
    var curve = options.orthogonal ? roundedRoute(options.points)
      : new THREE.CatmullRomCurve3(options.points || [p1.clone(), mid, p2.clone()]);
    var material = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.08 });
    if (options.stripe) {
      var pixels = new Uint8Array(8 * 4);
      for (var strip = 0; strip < 8; strip++) {
        var hex = strip < 3 ? options.stripe : colorHex;
        pixels.set([hex >> 16 & 255, hex >> 8 & 255, hex & 255, 255], strip * 4);
      }
      var insulation = new THREE.DataTexture(pixels, 1, 8);
      insulation.encoding = THREE.sRGBEncoding;
      insulation.needsUpdate = true;
      material.map = insulation;
      material.color.setHex(0xffffff);
    }
    var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, options.points ? 72 : 24, options.radius || 0.03, 8, false), material);
    cablesGroup.add(tube);

    if (energized) {
      for (var i = 0; i < (options.compact ? 1 : 2); i++) {
        var marker = new THREE.Mesh(
          options.direction ? new THREE.ConeGeometry(options.compact ? 0.025 : 0.068, options.compact ? 0.076 : 0.20, 8) : new THREE.SphereGeometry(options.compact ? 0.026 : 0.048, 8, 8),
          new THREE.MeshBasicMaterial({ color: options.direction ? 0xffdf83 : 0xfef08a })
        );
        cablesGroup.add(marker);
        var t = (i * 0.5 + (indexOffset || 0) * 0.13) % 1;
        placeSignal(marker, curve, t, options.direction);
        beads.push({ mesh: marker, curve: curve, t: t, direction: options.direction });
      }
    }
    return tube;
  }

  function drawInsulatedCable(start, end, connection, flow, index, options) {
    if (!start || !end) return;
    var paired = /±/.test(connection.from + connection.to);
    var count = paired ? 2 : 1;
    for (var pole = 0; pole < count; pole++) {
      var style = root.FAWired.getCableInsulation(connection, paired ? pole : connection.pole);
      var shift = new THREE.Vector3(0, paired ? (pole ? -0.021 : 0.021) : 0, 0);
      var settings = Object.assign({}, options, { stripe: style.stripe ? Number('0x' + style.stripe.slice(1)) : 0 });
      if (paired) settings.radius = settings.radius || 0.016;
      if (paired && settings.points) settings.points = settings.points.map(function (point) { return point.clone().add(shift); });
      var mesh = addCable3D(start.clone().add(shift), end.clone().add(shift), Number('0x' + style.color.slice(1)),
        flow && pole === 0, index, settings);
      if (mesh && connection.branch && !options.internal) mesh.userData.branch = connection.branch;
    }
  }

  function updateDetailCables() {
    detailCables.forEach(function (item) {
      item.mesh.material.color.setHex(!detailId || detailId === 'domino' || detailId.indexOf('base-') === 0 || !item.part || detailId === item.part ? item.color : 0x334155);
    });
  }

  function inspectPart(id) {
    var detail = detailTargets[id];
    if (!detail) return;
    detailId = id;
    if (onInspectCb) onInspectCb(id);
    var detectorBase = id.indexOf('base-') === 0;
    var relaySample = id === 'relay-sample' || id === 'relay-k2';
    var shutterLimit = id.indexOf('shutter-limit') === 0;
    camYaw = id === 'domino' ? 0.24 : detectorBase || shutterLimit ? 0.15 : relaySample ? 0.25 : 0.80;
    camPitch = relaySample ? 0.14 : id === 'domino' || detectorBase ? 0.19 : 0.31;
    camDist = id === 'domino' ? Math.max(1.66, 0.8 / camera.aspect)
      : relaySample ? Math.max(0.91, 0.74 / camera.aspect)
        : shutterLimit ? Math.max(1.53, 0.96 / camera.aspect)
        : Math.max(detectorBase ? (currentLessonSlug === 'parking-fire-shutter' ? 1.1 : 2.85) : 3.0, detail.span / Math.min(0.53, 0.54 * camera.aspect));
    panOffset.set(0, 0, 0);
    updateDetailCables();
    updateCamera();
    updateDetailToolbar();
  }

  function updateDetailToolbar() {
    var bar = document.getElementById('pbl-detail-tools');
    var ids = Object.keys(detailTargets);
    if (!bar) return;
    bar.hidden = !ids.length;
    bar.replaceChildren();
    ids.forEach(function (id) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'hiw-tb-pill';
      button.textContent = detailTargets[id].name;
      button.dataset.part = id;
      button.setAttribute('aria-pressed', String(detailId === id));
      button.classList.toggle('active', detailId === id);
      button.onclick = function () {
        inspectPart(id);
        bar.querySelector('[data-part="' + id + '"]').focus();
      };
      bar.appendChild(button);
    });
  }

  function build3DEolBadge(eolOhms, x, y, z) {
    var M = root.FAWired.StageModels;
    var g = new THREE.Group();
    var body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.24, 14),
      new THREE.MeshStandardMaterial({ color: eolOhms === 3300 ? 0xfdba74 : (eolOhms === 10000 ? 0xc084fc : 0x60a5fa), roughness: 0.4 })
    );
    body.rotation.z = Math.PI / 2;
    g.add(body);
    var txt = (eolOhms >= 1000 ? (eolOhms / 1000) + 'kΩ' : eolOhms + 'Ω') + ' EOL';
    var sp = M.label(txt, { h: 0.07, color: '#e9d5ff', border: 'rgba(168,85,247,0.8)' });
    sp.position.set(0, 0.13, 0);
    g.add(sp);
    g.position.set(x, y, z);
    benchGroup.add(g);
  }

  function collectLessonTopology(lesson) {
    var M = root.FAWired.StageModels;
    var sourceMap = {}, fieldMap = {}, modMap = {};
    var sourceList = [], fieldList = [], modList = [];

    // Ensure IDNet source pins are always available for wiring practice
    var pairs = (lesson.terminalPairs || []).slice();
    var hasIdnetPair = pairs.some(function (p) { return p.from.indexOf('IDNet') >= 0 || p.to.indexOf('IDNet') >= 0; });

    pairs.forEach(function (p) {
      [p.from, p.to].forEach(function (raw) {
        var ep = M.parseEndpoint(raw);
        if (ep.kind === 'source') {
          if (!sourceMap[ep.key]) { sourceMap[ep.key] = ep; sourceList.push(ep); }
        } else if (ep.kind === 'field') {
          if (!fieldMap[ep.key]) { fieldMap[ep.key] = ep; fieldList.push(ep); }
        } else if (ep.kind === 'module') {
          if (!modMap[ep.dev]) { modMap[ep.dev] = { dev: ep.dev, type: ep.type }; modList.push(modMap[ep.dev]); }
        }
      });
    });

    // If lesson has a 4090-9005 SRP (atrium-deluge-zone) where terminalPairs used TB*, still show SRP module!
    if (modList.length === 0 && lesson.modules) {
      lesson.modules.forEach(function (mStr) {
        if (mStr.indexOf('9005') >= 0) modList.push({ dev: 'SRP', type: 'SRP' });
        else if (mStr.indexOf('9118') >= 0) modList.push({ dev: 'IO', type: 'IO' });
        else if (mStr.indexOf('9002') >= 0) modList.push({ dev: 'RM', type: 'RM' });
        else if (mStr.indexOf('9101') >= 0) modList.push({ dev: 'MM', type: 'MM' });
        else if (mStr.indexOf('9001') >= 0) modList.push({ dev: 'IM', type: 'IM' });
      });
    }

    if (modList.length > 0 && !hasIdnetPair) {
      ['FACP:IDNet+', 'FACP:IDNet-'].forEach(function (k) {
        if (!sourceMap[k]) {
          var ep = M.parseEndpoint(k);
          sourceMap[k] = ep;
          sourceList.unshift(ep);
        }
      });
    }

    return { sources: sourceList, fields: fieldList, modules: modList };
  }

  function renderScene(lesson, state, sim, wiringValidation) {
    if (!scene || !root.FAWired.StageModels) return;
    if (currentLessonSlug !== lesson.slug) {
      lerpState = {};
      currentLessonSlug = lesson.slug;
      resetView();
    }

    disposeGroup(benchGroup);
    disposeGroup(cablesGroup);
    beads = [];
    calloutAnchors = [];
    screwMap = {};
    screwMeshes = {};
    cableEntries = {};

    var isPbl = lesson.sceneType === 'pbl';
    var tower = sim.tower;
    var isShutter = lesson.sceneType === 'fire_shutter' || !!tower;
    detailTargets = {};
    detailCables = [];
    var M = root.FAWired.StageModels;
    var I18n = root.FAWired.I18n;
    var topo = collectLessonTopology(lesson);
    var rawScrews = [], entries = [];
    var panelEndpoints = topo.sources.filter(function (ep) { return ep.dev === 'FACP' || ep.dev === 'FA'; });
    var otherEndpoints = topo.sources.filter(function (ep) { return ep.dev !== 'FACP' && ep.dev !== 'FA'; });

    benchSlab.visible = !lesson.detector && !isShutter;
    if (lesson.detector || isShutter) {
      var board = new THREE.Mesh(new THREE.BoxGeometry(7.68, 3.42, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xadb8c1, metalness: 0.32, roughness: 0.67 }));
      board.position.set(0.07, 1.51, -0.46);
      board.add(new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), new THREE.LineBasicMaterial({ color: 0x687784 })));
      benchGroup.add(board);
    }
    if (lesson.detector) {
      var order = ['LA+', 'LA-', 'LB+', 'LB-', 'Z+', 'Z-', 'P+', 'P-'];
      panelEndpoints.sort(function (a, b) {
        return order.indexOf(a.key.split(':')[1].replace('IDNet ', '')) -
          order.indexOf(b.key.split(':')[1].replace('IDNet ', ''));
      });
    }

    // 1. Left Source Panel (4100ES or AC DB + optional EPS)
    if (lesson.sceneType === 'em_exit') {
      var db = M.buildDB(state.acMainsOn !== false);
      db.position.set(-2.75, 0, -0.15);
      benchGroup.add(db);
    } else {
      var facp = M.build4100ES(sim, !!state.facpOpen, panelEndpoints);
      facp.group.position.set(-2.75, 0, lesson.detector ? -0.11 : -0.25);
      benchGroup.add(facp.group);
      rawScrews = rawScrews.concat(facp.screws);
      entries = entries.concat(facp.cableEntries);
      if (/^(P|S|SS|R|G|B|SCN)$/.test(lesson.cableCode || '')) {
        var eps = M.buildEPS(sim.dcV, tower ? otherEndpoints : null, rawScrews);
        eps.scale.set(0.68, 0.68, 0.68);
        eps.position.set(tower ? -1.55 : -2.75, 0, tower ? -0.04 : 0.95);
        benchGroup.add(eps);
      }
    }

    // 2. Source Terminal Strip
    if (otherEndpoints.length > 0 && !tower) {
      var sStrip = M.buildStrip(otherEndpoints, -1, I18n ? I18n.t('stripSource') : 'SOURCE');
      sStrip.group.position.set(lesson.detector ? -2.19 : -1.52, 0.05, 0.35);
      if (lesson.detector) sStrip.group.scale.setScalar(0.88);
      benchGroup.add(sStrip.group);
      rawScrews = rawScrews.concat(sStrip.screws);
    }

    // 3. Center 4090 Modules (1 to 4 modules with full 1..4 / 1..8 labeled pins)
    var mCount = topo.modules.length;
    topo.modules.forEach(function (mInfo, idx) {
      var built = M.buildModule(mInfo.dev, mInfo.type, sim, isShutter);
      if (tower) {
        built.group.scale.setScalar(0.77);
        built.group.position.set(-0.71, 1.03, -0.06);
      } else if (mCount === 1) {
        built.group.position.set(lesson.detector ? -0.47 : -0.12, 0.88, lesson.detector ? -0.382 : 0.2);
      } else if (mCount === 2) {
        built.group.scale.set(0.78, 0.78, 0.78);
        built.group.position.set(isShutter ? -0.97 : -0.12, idx === 0 ? (isShutter ? 1.89 : 1.48) : 0.56, isShutter ? -0.06 : 0.2);
      } else {
        var col = idx % 2;
        var row = Math.floor(idx / 2);
        built.group.scale.set(0.66, 0.66, 0.66);
        built.group.position.set(-0.52 + col * 0.82, 1.52 - row * 0.92, 0.22);
      }
      benchGroup.add(built.group);
      rawScrews = rawScrews.concat(built.screws);
    });

    // 4. Field Terminal Strip + 3D EOL Resistor
    if (topo.fields.length > 0 && !isPbl && !isShutter && !lesson.detector) {
      var fStrip = M.buildStrip(topo.fields, 1, I18n ? I18n.t('stripField') : 'FIELD');
      fStrip.group.position.set(1.18, 0.05, 0.35);
      benchGroup.add(fStrip.group);
      rawScrews = rawScrews.concat(fStrip.screws);
    }

    var showEolOhm = wireMode
      ? (wiringValidation && wiringValidation.wireEol > 0 ? wiringValidation.wireEol : 0)
      : ((lesson.eolValue > 0 && state.eolFault !== 'open') ? lesson.eolValue : 0);
    if (showEolOhm > 0 && !lesson.detector) {
      build3DEolBadge(showEolOhm, 1.18, 0.16, 0.68);
    }

    // 5. Right Dedicated Field Hardware Model
    var field = M.buildFieldDevice(lesson, state, sim);
    field.group.position.set(isPbl ? 1.86 : lesson.detector || tower ? 0 : isShutter ? 0.41 : 2.55, 0, lesson.detector ? -0.267 : -0.08);
    rawScrews = rawScrews.concat(field.screws);
    benchGroup.add(field.group);
    animRefs = field.anim || { spinners: [], blinkers: [], lerps: [], pulses: [] };

    // Apply current lerp values immediately so re-renders don't snap back to 0
    (animRefs.lerps || []).forEach(function (lp) {
      if (!(lp.key in lerpState)) lerpState[lp.key] = lp.target == null ? lp.initial : lp.target;
      lp.apply(lerpState[lp.key]);
    });

    // Compute exact world positions of every screw terminal
    benchGroup.updateMatrixWorld(true);
    rawScrews.forEach(function (item) {
      if (!item || !item.key || !item.mesh) return;
      var wp = new THREE.Vector3();
      wp.setFromMatrixPosition(item.mesh.matrixWorld);
      screwMap[item.key] = wp;
      screwMeshes[item.key] = item.mesh;
    });
    entries.concat(field.cableEntries).forEach(function (entry) {
      cableEntries[entry.key] = entry.mesh.getWorldPosition(new THREE.Vector3());
    });
    highlightSelectedScrew();

    Object.keys(field.details).forEach(function (id) {
      var item = field.details[id];
      var first = item.part.getWorldPosition(new THREE.Vector3());
      var last = item.anchor.getWorldPosition(new THREE.Vector3());
      detailTargets[id] = {
        name: item.name, span: first.distanceTo(last),
        center: first.add(last).multiplyScalar(0.5)
      };
    });
    if (detailId && !detailTargets[detailId]) resetView();
    else updateDetailToolbar();

    if (state.facpOpen && lesson.sceneType !== 'em_exit') {
      panelEndpoints.forEach(function (ep, i) {
        if (wireMode && !customWires.some(function (wire) { return wire.from === ep.key || wire.to === ep.key; })) return;
        var pin = screwMap[ep.key], entry = cableEntries[ep.key];
        var points = [pin, new THREE.Vector3(pin.x, pin.y - 0.09, pin.z + 0.065),
          new THREE.Vector3(entry.x - 0.13, entry.y, pin.z + 0.065), entry];
        var pair = lesson.terminalPairs.find(function (wire) { return wire.from === ep.key || wire.to === ep.key; });
        if (pair && (!lesson.detector || root.FAWired.isDetectorWireVisible(state, pair))) {
          drawInsulatedCable(pin, entry, pair, false, i, { points: points, radius: 0.012, internal: true });
        }
      });
    }
    field.internalWires.forEach(function (wire, i) {
      if (wireMode && (!wire.terminal || !customWires.some(function (w) { return w.from === wire.terminal || w.to === wire.terminal; }))) return;
      var points = wire.points.map(function (point) {
        return point.space.localToWorld(new THREE.Vector3().fromArray(point.at));
      });
      var color = Number('0x' + root.FAWired.getCableInsulation(wire.circuit, wire.pole).color.slice(1));
      var mesh = addCable3D(points[0], points[points.length - 1], color, false, i, { points: points, radius: wire.radius || 0.011 });
      detailCables.push({ mesh: mesh, part: wire.part, color: color });
    });
    updateDetailCables();

    function endpoint(key, peer) {
      var oppositeSide = field.terminalSides[key];
      if (oppositeSide && !/^(FACP|FA|EPS):/.test(peer)) return oppositeSide.getWorldPosition(new THREE.Vector3());
      return cableEntries[key] || screwMap[key];
    }
    function touchesCabinetResistor(connection) {
      return isShutter && (connection.from.startsWith('EOL10:') || connection.to.startsWith('EOL10:') || /^R10_/.test(connection.to) || /^R10_/.test(connection.from));
    }
    // 6. Route 3D Cables
    var energized = !!(sim.loadActive || sim.relayEnergized || sim.sysState === 'ALARM' || sim.idnetV > 0);
    if (!wireMode) {
      // Guided Mode: connect all reference terminalPairs + IDNet link if module present
      var allGuided = (lesson.terminalPairs || []).slice();
      if (topo.modules.length > 0 && !allGuided.some(function (p) { return p.from.indexOf('IDNet') >= 0; })) {
        topo.modules.forEach(function (mInfo) {
          var pPlus = mInfo.type === 'IM' ? 1 : 3;
          var pMinus = mInfo.type === 'IM' ? 2 : 4;
          allGuided.unshift({ from: 'FACP:IDNet-', to: mInfo.dev + ':' + pMinus, code: 'L' });
          allGuided.unshift({ from: 'FACP:IDNet+', to: mInfo.dev + ':' + pPlus, code: 'L' });
        });
      }
      allGuided.forEach(function (p, idx) {
        if (lesson.detector && !root.FAWired.isDetectorWireVisible(state, p)) return;
        var cabinetWire = touchesCabinetResistor(p);
        if (cabinetWire && !state.shutterPanelOpen) return;
        var k1 = M.parseEndpoint(p.from).key;
        var k2 = M.parseEndpoint(p.to).key;
        var direction = isPbl ? p.direction : isShutter && p.branch === 'idnet' ? 1 : 0;
        var flow = lesson.detector ? sim.detectorState.branches[p.branch] : tower ? tower.branches[p.branch] : isShutter ? sim.shutterState.branches[p.branch] : energized;
        if (isPbl && p.code === 'L') flow = state.idnetOn;
        if (p.code === 'F' && 'lampWireOn' in state) flow = isPbl && p.id === 'fb' ? state.phonePlugged : state.lampWireOn && state.power24On;
        if (p.code === 'B' && 'auxCoPowerOn' in state) flow = flow && state.auxCoPowerOn;
        var start = endpoint(k1, k2), end = endpoint(k2, k1);
        var points = cabinetWire ? [start, end] : lesson.detector ? detectorRoute(start, end, p, idx) : isShutter ? shutterRoute(start, end, p, idx) : null;
        drawInsulatedCable(start, end, p, flow, idx, { direction: direction, radius: cabinetWire ? 0.004 : lesson.detector ? (state.traceWire ? 0.021 : 0.013) : tower ? 0.006 : isShutter ? 0.012 : isPbl ? 0.016 : 0.03,
          compact: isShutter || !!lesson.detector, points: points, orthogonal: !!points });
      });
    } else {
      // Interactive Terminal-to-Terminal Wiring Mode: draw ONLY user customWires
      var resById = {};
      if (wiringValidation && wiringValidation.wireResults) {
        wiringValidation.wireResults.forEach(function (r) { resById[r.id] = r; });
      }
      customWires.forEach(function (w, idx) {
        var r = resById[w.id];
        var flow = !!(r && r.valid && !r.wrongCable && sim.sysState !== 'TROUBLE');
        var direction = 0, reference = null;
        if (isPbl && r && r.valid && !r.wrongCable) {
          var sourceFirst = w.from.indexOf('FACP:') === 0;
          var source = sourceFirst ? w.from : w.to;
          var route = lesson.terminalPairs.find(function (pair) { return pair.from === source; });
          if (route) {
            direction = (sourceFirst ? 1 : -1) * (route.direction || 0);
            reference = route;
          }
        }
        var routeIndex = lesson.detector || isShutter ? lesson.terminalPairs.findIndex(function (pair) {
          return (pair.from === w.from && pair.to === w.to) || (pair.from === w.to && pair.to === w.from);
        }) : -1;
        var connection = routeIndex >= 0 ? lesson.terminalPairs[routeIndex] : w;
        var cabinetWire = touchesCabinetResistor(connection);
        if (cabinetWire && !state.shutterPanelOpen) return;
        var cable = Object.assign({}, connection, { code: w.code, id: reference ? reference.id : connection.id });
        var start = endpoint(connection.from, connection.to), end = endpoint(connection.to, connection.from);
        if (isShutter) {
          flow = !!(r && r.valid && !r.wrongCable && (tower || sim.shutterState).branches[connection.branch]);
          direction = connection.branch === 'idnet' ? 1 : 0;
        }
        var points = cabinetWire ? [start, end] : lesson.detector ? detectorRoute(start, end, connection, routeIndex >= 0 ? routeIndex : idx)
          : isShutter ? shutterRoute(start, end, connection, routeIndex >= 0 ? routeIndex : idx) : null;
        drawInsulatedCable(start, end, cable, flow, idx, { direction: direction, radius: cabinetWire ? 0.004 : lesson.detector ? 0.0105 : tower ? 0.006 : isShutter ? 0.012 : isPbl ? 0.016 : 0.03,
          compact: isShutter || !!lesson.detector, points: points, orthogonal: !!points });
      });
    }

    calloutAnchors = [
      { label: lesson.sceneType === 'em_exit' ? 'DB AC 220V' : '4100ES FACP', pos: new THREE.Vector3(-2.75, 2.92, -0.25) },
      { label: (lesson.modules && lesson.modules[0]) || 'Terminal Block', pos: new THREE.Vector3(-0.12, 2.05, 0.2) },
      { label: lesson.cableCode ? ('Line ' + lesson.cableCode + (lesson.eolValue ? ' · EOL ' + (lesson.eolValue >= 1000 ? (lesson.eolValue / 1000) + 'kΩ' : lesson.eolValue + 'Ω') : '')) : 'Field Device', pos: new THREE.Vector3(2.55, 2.25, -0.08) }
    ];
    if (lesson.detector) {
      calloutAnchors.splice(1, 2);
      var trace = lesson.terminalPairs.find(function (pair) { return pair.id === state.traceWire; });
      if (trace) {
        var from = endpoint(trace.from, trace.to), to = endpoint(trace.to, trace.from);
        calloutAnchors = [];
        if (from && to) {
          calloutAnchors.push({ label: '① ' + root.FAWired.formatDetectorTerminal(lesson, trace.from), pos: from });
          calloutAnchors.push({ label: '② ' + root.FAWired.formatDetectorTerminal(lesson, trace.to), pos: to, offset: 47 });
        }
      }
    }
    if (tower) {
      calloutAnchors.splice(1, 2,
        { label: '4090-9118 IO', pos: new THREE.Vector3(-0.71, 1.62, 0.12) },
        { label: 'GD40-25A-12P', pos: new THREE.Vector3(-1.60, 2.23, 0.12) });
    } else if (isShutter) {
      calloutAnchors.splice(1, 2,
        { label: '4090-9118 IO', pos: new THREE.Vector3(-0.97, 2.43, -0.06) },
        { label: '60A', pos: new THREE.Vector3(1.38, 2.48, 0.02) });
    }
    if (isPbl) {
      calloutAnchors.splice(1, 2, { label: 'PBL', pos: new THREE.Vector3(1.86, 1.62, -0.08) });
    }
  }

  function autoWireLesson(lesson) {
    var M = root.FAWired.StageModels;
    customWires = [];
    var topo = collectLessonTopology(lesson);
    var pairs = (lesson.terminalPairs || []).slice();
    if (topo.modules.length > 0 && !pairs.some(function (p) { return p.from.indexOf('IDNet') >= 0; })) {
      topo.modules.forEach(function (mInfo) {
        var pPlus = mInfo.type === 'IM' ? 1 : 3;
        var pMinus = mInfo.type === 'IM' ? 2 : 4;
        pairs.unshift({ from: 'FACP:IDNet-', to: mInfo.dev + ':' + pMinus, code: 'L' });
        pairs.unshift({ from: 'FACP:IDNet+', to: mInfo.dev + ':' + pPlus, code: 'L' });
      });
    }
    pairs.forEach(function (p, i) {
      customWires.push({
        id: 'auto_' + i,
        from: M.parseEndpoint(p.from).key,
        to: M.parseEndpoint(p.to).key,
        code: p.code || lesson.cableCode || 'L'
      });
    });
    selectedTerminal = null;
  }

  function updateCallouts() {
    var layer = document.getElementById('callouts-layer');
    var svg = document.getElementById('callouts-svg');
    var pills = document.getElementById('callouts-pills');
    if (!layer || !svg || !pills || !camera || !wrapEl) return;

    layer.style.display = labelsVisible ? 'block' : 'none';
    if (!labelsVisible) return;

    var w = wrapEl.clientWidth;
    var h = wrapEl.clientHeight;
    var svgHtml = '';
    var pillsHtml = '';

    for (var i = 0; i < calloutAnchors.length; i++) {
      var a = calloutAnchors[i];
      var v = a.pos.clone().project(camera);
      if (v.z > 1) continue;
      var sx = (v.x * 0.5 + 0.5) * w;
      var sy = (-v.y * 0.5 + 0.5) * h;
      var ly = Math.max(30, Math.min(h - 35, sy + (a.offset || -30)));
      svgHtml += '<line x1="' + sx + '" y1="' + sy + '" x2="' + sx + '" y2="' + ly + '" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="3 3"/>';
      svgHtml += '<circle cx="' + sx + '" cy="' + sy + '" r="4" fill="#f59e0b"/>';
      pillsHtml += '<div class="hiw-callout-pill" style="left:' + sx + 'px;top:' + ly + 'px">' + a.label + '</div>';
    }
    svg.innerHTML = svgHtml;
    pills.innerHTML = pillsHtml;
  }

  var clock = 0;
  function animate() {
    requestAnimationFrame(animate);
    clock += 0.016;

    // 1. Current beads along 3D cables
    for (var i = 0; i < beads.length; i++) {
      var b = beads[i];
      b.t = (b.t + 1 + 0.0075 * (b.direction || 1)) % 1;
      placeSignal(b.mesh, b.curve, b.t, b.direction);
    }

    // 2. Continuous spinners (pump shaft, exhaust fan, generator fan)
    (animRefs.spinners || []).forEach(function (sp) {
      if (sp.obj) sp.obj.rotation[sp.axis || 'z'] += (sp.speed || 0.25);
    });

    // 3. Strobe & alarm LED blinkers
    (animRefs.blinkers || []).forEach(function (bl) {
      if (bl.mat) {
        bl.mat.emissiveIntensity = Math.sin(clock * (bl.freq || 8)) > 0 ? bl.hi : bl.lo;
      }
    });

    // 4. Opacity pulses (smoke, CO2 mist, deluge spray, PA sound waves)
    (animRefs.pulses || []).forEach(function (pl) {
      if (pl.mat) {
        pl.mat.opacity = pl.base + Math.sin(clock * 4.5) * pl.amp;
      }
    });

    // 5. Smooth mechanical lerps (doors, elevator, tank water, damper blades, shutters)
    (animRefs.lerps || []).forEach(function (lp) {
      if (lp.target == null) return;
      var cur = (lp.key in lerpState) ? lerpState[lp.key] : lp.target;
      var next = cur + (lp.target - cur) * 0.12;
      if (Math.abs(lp.target - next) < 0.002) next = lp.target;
      lerpState[lp.key] = next;
      lp.apply(next);
    });

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
      updateCallouts();
    }
  }

  function resetView() {
    if (!camera) return;
    detailId = null;
    if (onInspectCb) onInspectCb(null);
    var detectorView = currentLessonSlug === 'smoke-co-sensor' || currentLessonSlug === 'zam-conventional';
    var shutterView = currentLessonSlug === 'parking-fire-shutter';
    var multiShutterView = currentLessonSlug === 'multi-shutter-relays';
    camYaw = shutterView || multiShutterView ? 0.10 : detectorView ? 0.16 : 0.36;
    camPitch = shutterView || multiShutterView ? 0.19 : detectorView ? 0.12 : 0.44;
    camDist = multiShutterView ? Math.max(9.8, 11.1 / camera.aspect)
      : shutterView ? Math.max(9.4, 9.0 / camera.aspect) : 7.8;
    panOffset.set(0, 0, 0);
    updateDetailCables();
    updateCamera();
    updateDetailToolbar();
  }

  root.FAWired.Stage3D = {
    init: init,
    renderScene: renderScene,
    rotateLeft: function () { camYaw -= 0.35; updateCamera(); },
    rotateRight: function () { camYaw += 0.35; updateCamera(); },
    zoomIn: function () { camDist = Math.max(1.2, camDist / 1.18); updateCamera(); },
    zoomOut: function () { camDist = Math.min(16, camDist * 1.18); updateCamera(); },
    resetView: resetView,
    inspectPart: inspectPart,
    toggleLabels: function () { labelsVisible = !labelsVisible; return labelsVisible; },
    setWireMode: function (v) { wireMode = !!v; selectedTerminal = null; highlightSelectedScrew(); },
    setCableCode: function (c) { activeCableCode = c || 'L'; },
    getCustomWires: function () { return customWires.slice(); },
    getSelectedTerminal: function () { return selectedTerminal; },
    selectWireTerminal: function (key) {
      if (wireMode && key) handleTerminalClick(key);
    },
    removeCustomWire: function (id) {
      customWires = customWires.filter(function (w) { return w.id !== id; });
    },
    clearCustomWires: function () { customWires = []; selectedTerminal = null; highlightSelectedScrew(); },
    autoWireLesson: autoWireLesson
  };
})(window);
