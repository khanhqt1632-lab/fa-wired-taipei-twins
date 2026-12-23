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
    var center = detail ? detail.center.clone() : new THREE.Vector3(isPbl ? 1.86 * (1 - overview) : isDetector ? 0.25 : 0, isDetector ? 1.26 : isDamperBoard() ? 1.50 : 0.95, 0);
    if (kitScene && !detail) center.set(kitView().cx - 0.07, kitView().cy, 0);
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
      if (!wireMode && (isDamperBoard() || currentLessonSlug === 'parking-fire-shutter' || currentLessonSlug === 'multi-shutter-relays')) {
        var wireHit = raycaster.intersectObjects(cablesGroup.children).find(function (hit) { return hit.object.userData.traceKey; });
        var front = hits.find(function (hit) { return hit.object.isMesh && !hit.object.material.transparent; });
        if (wireHit && (!front || wireHit.distance < front.distance)) {
          var picker = document.getElementById('damper-wire-select');
          picker.value = picker.value === wireHit.object.userData.traceKey ? '' : wireHit.object.userData.traceKey;
          picker.dispatchEvent(new Event('change'));
          return;
        }
      }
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

  var kitScene = '';
  function kitView() { return root.FAWired.FieldKit.view(kitScene); }
  function isDamperBoard() {
    return !!kitScene || currentLessonSlug === 'dual-smoke-dampers' || currentLessonSlug === 'indoor-smoke-damper' || currentLessonSlug === 'fire-pump' || currentLessonSlug === 'smoke-exhaust-fan' || currentLessonSlug === 'sprinkler-waterflow' || currentLessonSlug === 'magnetic-door-lock';
  }

  function damperOverviewDistance() {
    if (kitScene) {
      var v = kitView();
      return Math.max(v.h * 1.243, v.w * 1.052 / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    }
    return Math.max(4.25, 8.94 / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }

  function resize() {
    if (!renderer || !wrapEl) return;
    var w = wrapEl.clientWidth || 720;
    var h = wrapEl.clientHeight || 460;
    renderer.setSize(w, h, false);
    var fitDampers = isDamperBoard() && !detailId && Math.abs(camDist - damperOverviewDistance()) < 0.001;
    camera.aspect = w / h;
    if (fitDampers) camDist = damperOverviewDistance();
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

  // Lessons 14 and 15 · one lane per conductor on the z = 0.17 plane (docs/QUY_TAC_HIEN_THI_DAY_3D.md).
  // No two wires share a lane or pass over a screw they do not land on; the few crossings that the
  // terminal order makes unavoidable are bridged in Z by DamperWiring.plan.
  // Each entry gives the bends between the two screws: V(x) = vertical lane, H(y) = horizontal lane.
  var SHUTTER_LANES = (function () {
    function V(x) { return function (s, e) { return [[x, s.y], [x, e.y]]; }; }
    function H(y) { return function (s, e) { return [[s.x, y], [e.x, y]]; }; }
    function path(list) { return function (s, e) { return list.map(function (p) { return [p[0] === 's' ? s.x : p[0] === 'e' ? e.x : p[0], p[1] === 's' ? s.y : p[1] === 'e' ? e.y : p[1]]; }); }; }
    var elbow = path([['e', 's']]); // across to the far screw's column, then straight in
    function rise(d) { return function (s, e) { return [[s.x, s.y + d], [e.x, s.y + d]]; }; }
    // Opening a cabinet (or exposing a detector base) moves the screws, so some lanes have two forms.
    function either(key, open, shut) { return function (s, e, st) { return (st[key] ? open : shut)(s, e, st); }; }
    // Lesson 15 cabinet: closed, DOWN NO sits above DOWN COM and both leave to the right (one bridge);
    // opened, the inner screws sit side by side and both leads drop first, so they never meet.
    function motor(drop, com) {
      return function (s, e, st) {
        if (st.shutterPanelOpen) return [[s.x, s.y - drop], [e.x, s.y - drop]];
        return com ? [[s.x + 0.10, s.y], [s.x + 0.10, s.y - 0.16], [e.x, s.y - 0.16]] : [[e.x, s.y]];
      };
    }
    return {
      // Lesson 14 · parking fire shutter
      // 4100ES → domino (left poles), then domino (right poles) → IO 3/4 and MM 1–4 (2.SO DO DAU DAY CUA SAP.dwg).
      la1: V(-2.12), la2: V(-2.08), lb1: V(-2.04), lb2: V(-2.00), p1: V(-1.96), p2: V(-1.92),
      d1: V(-1.45), d2: V(-1.41), r1: V(-1.50), r2: V(-1.54), q1: V(-1.58), q2: V(-1.62),
      l1: V(-1.37), l2: V(-1.33),
      // Opened, L+ and L- sit side by side, so both leads come up from below at their own height.
      c1: either('shutterPanelOpen', path([[0.692, 's'], [0.692, 2.20], ['e', 2.20]]), V(0.692)),
      c2: either('shutterPanelOpen', path([[0.772, 's'], [0.772, 2.13], ['e', 2.13]]), V(0.772)),
      m1: H(2.40), m2: path([[2.70, 's'], [2.70, 2.15], ['e', 2.15]]),
      f1: path([['s', 0.06], [3.56, 0.06], [3.56, 2.62], [-1.21, 2.62], [-1.21, 'e']]),
      f2: path([['s', 0.11], [3.48, 0.11], [3.48, 2.55], [-1.15, 2.55], [-1.15, 'e']]),
      f3: rise(0.04), f4: rise(0.04),
      // Detector heads on: the four screws of each head share one row. Heads off: L1/L2 sit low and
      // C1/C2 high on the base, so the L chain runs below and the C chain above (one bridge on z2).
      z1: elbow,
      z2: either('showDetectorTerminals', path([[-0.38, 's'], [-0.38, 0.78], ['e', 0.78]]), H(0.24)),
      z3: either('showDetectorTerminals', H(0.30), H(0.45)),
      z4: either('showDetectorTerminals', H(0.74), H(0.20)),
      z5: either('showDetectorTerminals', path([['s', 0.36], [0.68, 0.36], [0.68, 1.06], ['e', 1.06]]), H(0.80)),
      z6: H(0.90),
      // Lesson 15 · twin tower shutters
      'srcLA+': V(-2.06), 'srcLA-': V(-2.00), 'srcLB+': V(-1.94), 'srcLB-': V(-1.88),
      'busLA+': V(-1.16), 'busLA-': V(-1.22), 'busLB+': V(-1.28), 'busLB-': V(-1.34),
      'eps+': V(-1.71), 'eps-': path([['s', 0.05], [-1.76, 0.05], [-1.76, 'e']]),
      common: path([[-1.42, 's'], [-1.42, 0.64], [-0.40, 0.64], [-0.40, 'e']]),
      'k1+': V(-0.10), 'k1-': path([[-1.48, 's'], [-1.48, 0.56], ['e', 0.56]]),
      'k2+': H(2.12), 'k2-': path([[0.22, 's'], [0.22, 2.24], [2.44, 2.24], [2.44, 'e']]),
      dryA1: elbow, dryB1: elbow, dryA2: elbow, dryB2: elbow,
      down1: motor(0.13), down2: motor(0.13), com1: motor(0.07, true), com2: motor(0.07, true),
      posA1: rise(0.03), posB1: rise(0.03), posA2: rise(0.03), posB2: rise(0.03),
      return1: path([['s', 0.09], [3.82, 0.09], [3.82, 2.46], [-1.09, 2.46], [-1.09, 'e']]),
      return2: path([['s', 0.15], [3.76, 0.15], [3.76, 2.40], [-1.04, 2.40], [-1.04, 'e']])
    };
  })();

  function shutterRoute(start, end, connection, index, state) {
    if (!start || !end) return null;
    var z = 0.17;
    var points = [start, new THREE.Vector3(start.x, start.y, z)];
    var lanes = SHUTTER_LANES[connection.id];
    if (lanes) {
      lanes(start, end, state || {}).forEach(function (p) { points.push(new THREE.Vector3(p[0], p[1], z)); });
    } else if (connection.branch === 'extension') {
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
    // One routing plane; crossings get Z bridges instead of separate depth layers.
    var z = -0.195;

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
    var curve = options.curve || (options.orthogonal ? roundedRoute(options.points)
      : new THREE.CatmullRomCurve3(options.points || [p1.clone(), mid, p2.clone()]));
    var material = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.08 });
    if (options.muted) {
      material.transparent = true;
      material.opacity = 0.10;
      material.depthWrite = false;
    }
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
    var steps = options.curve ? Math.max(24, Math.ceil(curve.getLength() / 0.012)) : options.points ? 72 : 24;
    var geometry = new THREE.TubeGeometry(curve, steps, options.radius || 0.03, 8, false);
    if (options.gaps) root.FAWired.DamperWiring.cutGaps(geometry, options.gaps);
    var tube = new THREE.Mesh(geometry, material);
    cablesGroup.add(tube);

    if (energized && !options.muted) {
      for (var i = 0; i < (options.compact ? 1 : 2); i++) {
        var marker = new THREE.Mesh(
          options.direction ? new THREE.ConeGeometry(options.compact ? 0.025 : 0.068, options.compact ? 0.076 : 0.20, 8) : new THREE.SphereGeometry(options.smallSignal ? 0.015 : options.compact ? 0.026 : 0.048, 8, 8),
          new THREE.MeshBasicMaterial({ color: options.direction ? 0xffdf83 : 0xfef08a })
        );
        cablesGroup.add(marker);
        var t = (i * 0.5 + (indexOffset || 0) * 0.13) % 1;
        placeSignal(marker, curve, t, options.direction);
        beads.push({ mesh: marker, tube: tube, gaps: options.gaps, curve: curve, t: t, direction: options.direction });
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
    return mesh;
  }

  var damperWireEnds = [], damperWireKey = '';
  function updateDamperWirePicker(routes, enabled, i18n) {
    var bar = document.getElementById('damper-wire-bar');
    bar.hidden = !enabled;
    damperWireEnds = [];
    if (!enabled) { damperWireKey = ''; return; }

    var select = document.getElementById('damper-wire-select');
    var visible = routes.filter(function (r) { return !r.options.internal && !r.options.muted; });
    function words(vi, zh, en) { return i18n.pick({ vi: vi, zh: zh, en: en }); }
    var names = { INLET: words('Van lấy gió','進風閘門','Inlet'), EXHAUST: words('Van hút khói','排煙閘門','Exhaust'),
      PUSH: words('Nút nhấn','手動開關','Station'), DOM: 'Domino', PUMP: words('Tủ bơm','泵浦控制盤','Pump panel'), FAN1: words('Tủ quạt hút khói','排煙機盤','Exhaust fan panel'), FAN2: words('Tủ quạt cấp khí bù','補風機盤','Make-up fan panel'), EOLV: 'EOL ' + words('van','閘門','damper'),
      EOLP: 'EOL ' + words('nút nhấn','開關','station') };
    if (root.FAWired.AlarmValveScene) Object.assign(names, root.FAWired.AlarmValveScene.pinNames(words));
    if (root.FAWired.DoorHolderScene) Object.assign(names, root.FAWired.DoorHolderScene.pinNames(words));
    if (kitScene) Object.assign(names, root.FAWired.FieldKit.pinNames(kitScene));
    function pinName(key) {
      var parts = key.split(':');
      return (names[parts[0]] || parts[0]) + ' · ' + parts[1];
    }
    document.getElementById('damper-wire-label').textContent = words('Truy dây', '追線', 'Trace wire');
    document.getElementById('damper-jump-label').textContent = words('Dây giao nhau, cách điện', '跨線，無接點', 'Insulated crossing');
    select.replaceChildren(new Option(words('Chọn một dây để xem hai đầu','選擇導線以查看兩端','Choose a wire to see both ends'), ''));
    visible.forEach(function (r) { select.add(new Option(pinName(r.wire.from) + ' → ' + pinName(r.wire.to), r.key)); });
    select.disabled = !visible.length;
    function highlight(key) {
      var wire = visible.find(function (r) { return r.key === key; });
      damperWireKey = wire ? key : '';
      select.value = damperWireKey;
      damperWireEnds = wire ? [
        { pos: wire.start, label: words('Từ', '從', 'From') + ' ' + pinName(wire.wire.from), offset: -33 },
        { pos: wire.end, label: words('Đến', '至', 'To') + ' ' + pinName(wire.wire.to), offset: 32 }
      ] : [];
      routes.forEach(function (r) {
        var muted = !!r.options.muted || !!wire && r.key !== key && !(r.options.internal && r.wire.id === wire.wire.id);
        var material = r.mesh.material;
        material.opacity = muted ? 0.10 : 1;
        material.transparent = muted;
        material.depthWrite = !muted;
      });
    }
    select.onchange = function () { highlight(select.value); };
    highlight(damperWireKey);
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
    if (id.indexOf('damper-') === 0) {
      camYaw = 0.04;
      camPitch = 0.035;
      var viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var width = Math.max(detail.span + 0.65, 1.25);
      camDist = Math.max(detail.minHeight || 1.12, width / camera.aspect) / viewHeight;
    }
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
    var body = M.buildResistor(eolOhms, 0.24, 0.048);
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

    var hasEPS = lesson.kit ? sourceList.some(function (ep) { return ep.dev === 'EPS'; }) : lesson.sceneType !== 'em_exit' && (/^(P|S|SS|R|G|B|SCN)$/.test(lesson.cableCode) ||
      sourceList.some(function (ep) { return ep.dev === 'EPS'; }));
    return {
      panel: sourceList.filter(function (ep) { return ep.dev === 'FACP' || ep.dev === 'FA'; }),
      eps: hasEPS, epsPins: sourceList.filter(function (ep) { return ep.dev === 'EPS'; }),
      other: sourceList.filter(function (ep) { return !['FACP', 'FA', 'EPS'].includes(ep.dev); }),
      fieldStrip: !lesson.kit && !['pbl', 'fire_shutter', 'multi_shutter', 'dual_dampers', 'pump_room', 'fan_panel', 'alarm_valve', 'door_holder', 'detector_loop'].includes(lesson.sceneType) && fieldList.length > 0,
      fields: fieldList, modules: modList
    };
  }

  function renderScene(lesson, state, sim, wiringValidation) {
    if (!scene || !root.FAWired.StageModels) return;
    if (currentLessonSlug !== lesson.slug) {
      lerpState = {};
      currentLessonSlug = lesson.slug;
      kitScene = lesson.kit ? lesson.sceneType : '';
      resetView();
    }

    disposeGroup(benchGroup);
    disposeGroup(cablesGroup);
    beads = [];
    calloutAnchors = [];
    screwMap = {};
    screwMeshes = {};
    cableEntries = {};

    var flat = root.FAWired.DamperWiring, flatRoutes = [];
    var isPbl = lesson.sceneType === 'pbl';
    var tower = sim.tower;
    var isShutter = lesson.sceneType === 'fire_shutter' || !!tower;
    // Lesson 12 wire standard (docs/QUY_TAC_HIEN_THI_DAY_3D.md): flat orthogonal routes, rounded bends,
    // fanned leads at shared screws and Z bridges where unconnected wires cross.
    var pumpRoom = sim.pumpRoom, fans = sim.fans, board12 = !!(sim.dampers || pumpRoom || fans || sim.alarmValve || sim.doorHolder || sim.kit);
    // Bài 9 (alarm_valve, js/engine/alarm-valve-scene.js) và Bài 6 (door_holder, js/engine/door-holder-scene.js)
    // dùng bảng gá và vị trí thiết bị chuẩn như Bài 12; mô phỏng, dây và mô hình hiện trường nằm trong module riêng.
    // Các bài dựng lại (lesson.kit) dùng chung js/engine/field-kit.js: cảnh riêng của từng bài và đường dây tự tìm.
    var Kit = root.FAWired.FieldKit, kitBoard = sim.kit ? kitView() : null;
    var av = sim.alarmValve || sim.doorHolder || sim.kit, bench = sim.dampers || av;
    var AVS = sim.kit ? { route: function (a, b) { return a && b ? [a, b] : null; }, endpoint: function (key, peer, field) {
      // Domino: nguồn EPS và tín hiệu từ FACP luôn vào mặt trái, dây đi thiết bị luôn ra từ mặt phải.
      if (/^DOM:/.test(key)) return /^(FACP|EPS):/.test(peer) ? screwMap[key] : field.terminalSides[key].getWorldPosition(new THREE.Vector3());
      // Hàng cọc hai mặt trong hộp module: dây vào mặt nào gần thiết bị ở đầu kia hơn.
      var right = field.terminalSides[key], other = cableEntries[peer] || screwMap[peer];
      if (!right || !other) return null;
      var r = right.getWorldPosition(new THREE.Vector3()), l = screwMap[key];
      return Math.abs(other.x - r.x) < Math.abs(other.x - l.x) ? r : l;
    } } : sim.doorHolder ? root.FAWired.DoorHolderScene : root.FAWired.AlarmValveScene;
    var avTrace = sim.kit ? state.kitTrace : sim.doorHolder ? state.holderTrace : state.valveTrace;
    var flatStyle = board12 || !!lesson.detector || isShutter;
    detailTargets = {};
    detailCables = [];
    var M = root.FAWired.StageModels;
    var I18n = root.FAWired.I18n;
    var topo = collectLessonTopology(lesson);
    var rawScrews = [], entries = [];
    var panelEndpoints = topo.panel;
    var otherEndpoints = topo.other;

    benchSlab.visible = !lesson.detector && !isShutter && !board12;
    if (lesson.detector || isShutter || board12) {
      var board = new THREE.Mesh(new THREE.BoxGeometry(kitBoard ? kitBoard.w : board12 ? 8.50 : 7.68, kitBoard ? kitBoard.h : 3.42, 0.12),
        new THREE.MeshStandardMaterial({ color: flatStyle ? 0x657583 : 0xadb8c1, metalness: 0.32, roughness: 0.67 }));
      board.position.set(kitBoard ? kitBoard.cx : 0.07, kitBoard ? kitBoard.cy : 1.51, -0.46);
      board.add(new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), new THREE.LineBasicMaterial({ color: 0x687784 })));
      benchGroup.add(board);
    }
    if (lesson.detector || board12) {
      var order = ['LA+', 'LA-', 'LB+', 'LB-', 'Z+', 'Z-', 'P+', 'P-'];
      panelEndpoints.sort(function (a, b) {
        return order.indexOf(a.key.split(':')[1].replace('IDNet ', '')) -
          order.indexOf(b.key.split(':')[1].replace('IDNet ', ''));
      });
    }

    // 1. Left Source Panel (4100ES or AC DB + optional EPS)
    if (lesson.noFacp) {
      // Hệ không nối về tủ báo cháy (Bài 22): nguồn do cảnh của bài tự dựng.
    } else if (lesson.sceneType === 'em_exit') {
      var db = M.buildDB(state.acMainsOn !== false);
      db.position.set(-2.75, 0, -0.15);
      benchGroup.add(db);
    } else {
      var facp = M.build4100ES(sim, !!state.facpOpen, panelEndpoints);
      facp.group.position.set(-2.75, 0, lesson.detector ? -0.11 : -0.25);
      if (board12) {
        facp.group.scale.setScalar(0.87);
        facp.group.position.set(-3.50, 0.27, 0);
        flat.align(facp.group, facp.cableEntries[0].mesh, flat.plane);
      }
      benchGroup.add(facp.group);
      rawScrews = rawScrews.concat(facp.screws);
      entries = entries.concat(facp.cableEntries);
      if (topo.eps) {
        var eps = M.buildEPS(sim.dcV, topo.epsPins, rawScrews, sim.kit ? !!state.coversOpen : null);
        eps.scale.set(0.68, 0.68, 0.68);
        eps.position.set(bench ? -2.40 : tower ? -1.55 : -2.75, bench ? 0.09 : 0, tower || bench ? -0.04 : 0.95);
        if (bench) flat.align(eps, rawScrews.find(function (p) { return p.key.startsWith('EPS:'); }).mesh, flat.plane);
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
      var built = M.buildModule(mInfo.dev, mInfo.type, sim);
      if (fans) {
        // Lesson 13: two sets side by side, IO above IM (7. FAN.dwg).
        built.group.scale.setScalar(0.80);
        built.group.position.set(-1.45 + (/2$/.test(mInfo.dev) ? 3.20 : 0), mInfo.type === 'IO' ? 2.45 : 1.10, 0);
        flat.align(built.group, built.screws[0].mesh, flat.plane);
      } else if (pumpRoom) {
        // Lesson 10: one column as drawn in 4. SO DO DAU DAY PHONG BOM (IO#1, IO#2, IM#1, IM#2 top to bottom).
        built.group.scale.setScalar(0.74);
        built.group.position.set(-1.10, { IO1: 2.72, IO2: 1.82, IM1: 0.98, IM2: 0.26 }[mInfo.dev] || 1.5, 0);
        flat.align(built.group, built.screws[0].mesh, flat.plane);
      } else if (sim.kit) {
        var pose = Kit.modulePose(lesson.sceneType, mInfo.dev);
        built.group.scale.setScalar(pose[2]);
        built.group.position.set(pose[0], pose[1], 0);
        flat.align(built.group, built.screws[0].mesh, flat.plane);
      } else if (bench) {
        built.group.scale.setScalar(0.86);
        built.group.position.set(-1.22, mInfo.type === 'RM' ? 2.05 : mInfo.type === 'IO' ? 1.84 : 0.53, 0);
        flat.align(built.group, built.screws[0].mesh, flat.plane);
      } else if (tower) {
        built.group.scale.setScalar(0.77);
        built.group.position.set(-0.71, 1.03, -0.06);
      } else if (mCount === 1) {
        built.group.position.set(lesson.detector ? -0.47 : -0.12, 0.88, lesson.detector ? -0.382 : 0.2);
      } else if (mCount === 2) {
        built.group.scale.set(0.78, 0.78, 0.78);
        built.group.position.set(isShutter ? -0.82 : -0.12, idx === 0 ? (isShutter ? 1.89 : 1.48) : 0.56, isShutter ? -0.06 : 0.2);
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
    if (topo.fieldStrip) {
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
    field.group.position.set(isPbl ? 1.86 : lesson.detector || tower || board12 ? 0 : isShutter ? 0.41 : 2.55, 0, lesson.detector ? -0.267 : -0.08);
    if (board12) field.group.position.z = flat.plane;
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
        name: item.name, span: first.distanceTo(last), minHeight: item.minHeight,
        center: first.add(last).multiplyScalar(0.5)
      };
    });
    if (sim.dampers && state.coversOpen) {
      var from = screwMap['IM:1'], to = screwMap['EOLP:B'];
      detailTargets['damper-manual'] = {
        name: 'IM ↔ ' + ({ vi: 'Nút nhấn', zh: '手動開關', en: 'Manual station' }[I18n.lang] || 'PUSH'),
        span: to.x - from.x,
        center: from.clone().lerp(to, 0.5)
      };
    }
    if (detailId && !detailTargets[detailId]) resetView();
    else updateDetailToolbar();

    if (state.facpOpen && lesson.sceneType !== 'em_exit' && !lesson.noFacp) {
      panelEndpoints.forEach(function (ep, i) {
        if (wireMode && !customWires.some(function (wire) { return wire.from === ep.key || wire.to === ep.key; })) return;
        var pin = screwMap[ep.key], entry = cableEntries[ep.key];
        var points = [pin, new THREE.Vector3(pin.x, pin.y - 0.09, pin.z + 0.065),
          new THREE.Vector3(entry.x - 0.13, entry.y, pin.z + 0.065), entry];
        var pair = lesson.terminalPairs.find(function (wire) { return wire.from === ep.key || wire.to === ep.key; });
        if (pair && (!lesson.detector || root.FAWired.isDetectorWireVisible(state, pair))) {
          if (board12) {
            var lane = entry.x - 0.10 - 0.035 * i;
            points = [pin, new THREE.Vector3(lane, pin.y - 0.031 * (i + 1), flat.plane),
              new THREE.Vector3(lane, entry.y, flat.plane), entry];
          }
          drawRoute(pin, entry, pair, false, i, { points: points, radius: 0.012, internal: true, muted: mutedDamperWire(pair) });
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
      var sceneEnd = av && AVS.endpoint ? AVS.endpoint(key, peer, field) : null;
      if (sceneEnd) return sceneEnd;
      var oppositeSide = field.terminalSides[key];
      if (oppositeSide) {
        var outlet = sim.dampers && /^(INLET|EXHAUST):/.test(key)
          ? key.startsWith('INLET:') && peer.startsWith('EXHAUST:') || key.startsWith('EXHAUST:') && peer.startsWith('PUSH:')
          : !/^(FACP|FA|EPS):/.test(peer);
        if (outlet) return oppositeSide.getWorldPosition(new THREE.Vector3());
      }
      return cableEntries[key] || screwMap[key];
    }
    function damperRoute(start, end, wire) {
      if (!start || !end) return null;
      var branch = wire.branch;
      if (branch === 'bus' && (wire.from.startsWith('FACP:') || wire.to.startsWith('FACP:'))) return [start, end];
      if (branch === 'open' || branch === 'close' || branch === 'fbLink' || /^link/.test(branch) || branch === 'manual' || branch === 'eolValve' || branch === 'eolPush') return [start, end];

      var pole = wire.pole || 0;
      var spacing = 0.054;
      var offset = pole * spacing;
      var z = flat.plane;
      var points = [start];
      function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
      function jog(x) {
        point(x, start.y);
        point(x, end.y);
      }
      function channel(exitX, level, entryX) {
        point(exitX, start.y);
        point(exitX, level);
        point(entryX, level);
        point(entryX, end.y);
      }

      point(start.x, start.y);
      switch (branch) {
        case 'bus':
          if (wire.from.startsWith('IO:')) jog(-1.80 + offset);
          else if (wire.from.startsWith('IM:')) jog(-2.05 + offset);
          else jog(-1.93 - offset);
          break;
        case 'supply':
          channel(start.x, start.y - (pole ? 0.12 : 0.04), -2.77 + offset);
          break;
        case 'feed':
          channel(-2.19, 1.30, end.x + 0.11);
          break;
        case 'common':
          channel(-2.25, 1.20, end.x - 0.21);
          break;
        case 'feedback':
          channel(-1.71 - offset, 2.53 + offset, end.x - 0.50 + offset);
          break;
        case 'indicator':
          jog(2.82 + offset);
          break;
        case 'park':
          channel(3.02, 1.16, 3.70);
          break;
        default: {
          var midX = (start.x + end.x) / 2;
          if (Math.abs(start.x - end.x) < 0.08) midX = Math.min(start.x, end.x) - 0.28 - 0.11 * Math.abs(start.y - end.y);
          jog(midX);
        }
      }
      point(end.x, end.y);
      points.push(end);
      return points;
    }
    // Lesson 10 lanes: IDNet on the left of the module column, pump-panel runs on the right (4. SO DO DAU DAY PHONG BOM).
    function pumpRoute(start, end, wire) {
      if (!start || !end) return null;
      var branch = wire.branch, pole = wire.pole || 0, z = flat.plane, points = [start];
      function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
      if (/^eol/.test(branch)) return [start, end];
      if (branch === 'bus') {
        if (wire.from.startsWith('FACP:') || wire.to.startsWith('FACP:')) return [start, end];
        var lane = wire.to.startsWith('DOM:LB') ? -1.98 - (1 - pole) * 0.054 : -1.70 - (1 - pole) * 0.054;
        point(start.x, start.y); point(lane, start.y); point(lane, end.y); point(end.x, end.y);
      } else if (branch === 'run') {
        var over = 3.13 + pole * 0.054, down = 0.12 + pole * 0.054;
        point(start.x, start.y); point(start.x - 0.12 - pole * 0.054, start.y); point(start.x - 0.12 - pole * 0.054, over);
        point(down, over); point(down, end.y); point(end.x, end.y);
      } else if (branch === 'low') {
        point(start.x, start.y); point(start.x - 0.12 - pole * 0.054, start.y); point(start.x - 0.12 - pole * 0.054, end.y); point(end.x, end.y);
      } else if (Math.abs(start.y - end.y) > 0.005) {
        var mid = (start.x + end.x) / 2;
        point(start.x, start.y); point(mid, start.y); point(mid, end.y); point(end.x, end.y);
      } else return [start, end];
      points.push(end);
      return points;
    }
    // Lesson 13 · 7. FAN.dwg board: two sets (IO above IM, then the fan panel) side by side, 3.20 apart.
    function fanRoute(start, end, wire) {
      if (!start || !end) return null;
      var branch = wire.branch, from = wire.from;
      if (branch === 'bus' && (from.startsWith('FACP:') || wire.to.startsWith('FACP:'))) return [start, end];
      if (/^eol/.test(branch)) return [start, end];
      var pole = wire.pole || 0, off = pole * 0.054, z = flat.plane;
      var set = /^(IO|IM)2:/.test(from) || /^FAN2:/.test(wire.to) ? 3.20 : 0;
      var points = [start];
      function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
      function jog(x) { point(x, start.y); point(x, end.y); }
      function channel(exitX, level, entryX) { point(exitX, start.y); point(exitX, level); point(entryX, level); point(entryX, end.y); }
      point(start.x, start.y);
      if (branch === 'bus') {
        if (from.startsWith('DOM:')) jog(-2.10 - off);
        else if (/^IO\d:/.test(from)) jog(-1.93 - off + set);
        else if (from.startsWith('IM1:')) channel(-2.10 - off, 0.24 - off, 1.10 - off);
        else channel(0.95 - off, 0.06 - off, -2.27 - off);
      } else if (/^start/.test(branch)) jog(-0.86 + off + set);
      else if (/^run/.test(branch)) channel(-1.93 - off + set, 3.05 + off, -0.99 + off + set);
      else if (/^fault/.test(branch)) jog(-0.73 + off + set);
      point(end.x, end.y);
      points.push(end);
      return points;
    }
    function drawRoute(start, end, wire, flow, index, options) {
      if (!flatStyle) return drawInsulatedCable(start, end, wire, flow, index, options);
      if (!start || !end) return;
      flatRoutes.push({ key: wire.from + '>' + wire.to + (options.internal ? '/inside' : ''),
        points: options.points, wire: wire, options: options, start: start, end: end, flow: flow, index: index });
    }
    function mutedDamperWire(wire) {
      if (av) return !!(wire.traceGroup && avTrace && avTrace !== 'all' && avTrace !== wire.traceGroup);
      if (fans) return !!(wire.traceGroup && state.fanTrace && state.fanTrace !== 'all' && state.fanTrace !== wire.traceGroup);
      if (pumpRoom) return !!(wire.traceGroup && state.pumpTrace && state.pumpTrace !== 'all' && state.pumpTrace !== wire.traceGroup);
      var trace = sim.dampers ? state.damperTrace : '';
      return !!trace && !!wire.traceGroup && trace !== 'all' && trace !== wire.traceGroup;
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
        if (sim.dampers && !state.coversOpen && (p.branch === 'eolValve' || p.branch === 'eolPush')) return;
        if (av && !state.coversOpen && /^eol/.test(p.branch)) return;
        if (av && AVS.skip && AVS.skip(p, state)) return;
        if (pumpRoom && !state.coversOpen && /^eol/.test(p.branch)) return;
        if (fans && !state.coversOpen && /^eol/.test(p.branch || '')) return;
        if (lesson.detector && !root.FAWired.isDetectorWireVisible(state, p)) return;
        var cabinetWire = touchesCabinetResistor(p);
        if (cabinetWire && !state.shutterPanelOpen) return;
        var k1 = M.parseEndpoint(p.from).key;
        var k2 = M.parseEndpoint(p.to).key;
        var direction = isPbl ? p.direction : isShutter && p.branch === 'idnet' ? 1 : 0;
        var flow = av ? !!av.branches[p.branch] : fans ? !!fans.branches[p.branch] : pumpRoom ? pumpRoom.branches[p.branch] : sim.dampers ? sim.dampers.branches[p.branch] : lesson.detector ? sim.detectorState.branches[p.branch] : tower ? tower.branches[p.branch] : isShutter ? sim.shutterState.branches[p.branch] : energized;
        if (isPbl && p.code === 'L') flow = state.idnetOn;
        if (p.code === 'F' && 'lampWireOn' in state) flow = isPbl && p.id === 'fb' ? state.phonePlugged : state.lampWireOn && state.power24On;
        if (p.code === 'B' && 'auxCoPowerOn' in state) flow = flow && state.auxCoPowerOn;
        var start = endpoint(k1, k2), end = endpoint(k2, k1);
        var points = av ? AVS.route(start, end, p, flat.plane) : fans ? fanRoute(start, end, p) : pumpRoom ? pumpRoute(start, end, p) : sim.dampers ? damperRoute(start, end, p) : cabinetWire ? [start, end] : lesson.detector ? detectorRoute(start, end, p, idx) : isShutter ? shutterRoute(start, end, p, idx, state) : null;
        drawRoute(start, end, p, flow, idx, { direction: direction, muted: mutedDamperWire(p), smallSignal: flatStyle, radius: cabinetWire ? 0.004 : lesson.detector && state.traceWire ? 0.021 : flatStyle ? 0.012 : isPbl ? 0.016 : 0.03,
          compact: isShutter || !!lesson.detector || board12, points: points, orthogonal: !!points, cabinet: cabinetWire });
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
        var routeIndex = lesson.detector || isShutter || board12 ? lesson.terminalPairs.findIndex(function (pair) {
          return (pair.from === w.from && pair.to === w.to) || (pair.from === w.to && pair.to === w.from);
        }) : -1;
        var connection = routeIndex >= 0 ? lesson.terminalPairs[routeIndex] : w;
        if (sim.dampers && !state.coversOpen && (connection.branch === 'eolValve' || connection.branch === 'eolPush')) return;
        if (av && !state.coversOpen && /^eol/.test(connection.branch)) return;
        if (pumpRoom && !state.coversOpen && /^eol/.test(connection.branch)) return;
        if (fans && !state.coversOpen && /^eol/.test(connection.branch || '')) return;
        var cabinetWire = touchesCabinetResistor(connection);
        if (cabinetWire && !state.shutterPanelOpen) return;
        var cable = Object.assign({}, connection, { code: w.code, id: reference ? reference.id : connection.id });
        var start = endpoint(connection.from, connection.to), end = endpoint(connection.to, connection.from);
        if (bench) flow = !!(r && r.valid && !r.wrongCable && bench.branches[connection.branch]);
        if (pumpRoom) flow = !!(r && r.valid && !r.wrongCable && pumpRoom.branches[connection.branch]);
        if (fans) flow = !!(r && r.valid && !r.wrongCable && fans.branches[connection.branch]);
        if (av) flow = !!(r && r.valid && !r.wrongCable && av.branches[connection.branch]);
        if (isShutter) {
          flow = !!(r && r.valid && !r.wrongCable && (tower || sim.shutterState).branches[connection.branch]);
          direction = connection.branch === 'idnet' ? 1 : 0;
        }
        var points = av ? AVS.route(start, end, connection, flat.plane) : fans ? fanRoute(start, end, connection) : pumpRoom ? pumpRoute(start, end, connection) : sim.dampers ? damperRoute(start, end, connection) : cabinetWire ? [start, end] : lesson.detector ? detectorRoute(start, end, connection, routeIndex >= 0 ? routeIndex : idx)
          : isShutter ? shutterRoute(start, end, connection, routeIndex >= 0 ? routeIndex : idx, state) : null;
        drawRoute(start, end, cable, flow, idx, { direction: direction, muted: mutedDamperWire(cable), smallSignal: flatStyle, radius: cabinetWire ? 0.004 : flatStyle ? 0.012 : isPbl ? 0.016 : 0.03,
          compact: isShutter || !!lesson.detector || board12, points: points, orthogonal: !!points, cabinet: cabinetWire });
      });
    }

    if (sim.kit) {
      var kitRoutes = Kit.routeAll(lesson, endpoint, Kit.standardRects(lesson.sceneType, topo).concat(field.rects),
        Object.keys(screwMap).filter(function (k) { return !cableEntries[k]; }).map(function (k) { return screwMap[k]; }), Kit.bounds(lesson.sceneType));
      flatRoutes.forEach(function (r) {
        if (r.options.internal) return;
        var path = kitRoutes[r.wire.id];
        if (!path) {
          // Dây học viên nối ngoài sơ đồ chuẩn: đi ngang, dọc, ngang.
          var mid = (r.start.x + r.end.x) / 2;
          path = [[r.start.x, r.start.y], [mid, r.start.y], [mid, r.end.y], [r.end.x, r.end.y]];
        }
        r.points = Kit.points3D(path, r.start, r.end, flat.plane);
      });
    }
    if (flatStyle) {
      // The short 10 kΩ leads inside an open shutter cabinet start on the same screw as the field wire:
      // they are not crossings, so they skip the bridge planner.
      flat.plan(flatRoutes.filter(function (r) { return !r.options.cabinet; }), roundedRoute);
      flatRoutes.forEach(function (r) {
        if (r.options.cabinet) { r.curve = roundedRoute(r.points); r.gaps = []; r.jumps = []; }
        r.options.curve = r.curve;
        r.options.gaps = r.gaps;
        r.mesh = drawInsulatedCable(r.start, r.end, r.wire, r.flow, r.index, r.options);
        if (!r.options.internal && !r.options.muted) r.mesh.userData.traceKey = r.key;
      });
    }
    updateDamperWirePicker(flatRoutes, board12 || isShutter, I18n);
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
    if (board12) {
      calloutAnchors.splice(1,2);
      calloutAnchors[0].pos.set(-3.50, 2.72, 0);
      if (lesson.noFacp) calloutAnchors = [];
    } else if (tower) {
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

    var anchors = damperWireEnds.length ? damperWireEnds : calloutAnchors;
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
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
      if (b.gaps) b.mesh.visible = b.tube.material.opacity === 1 && !b.gaps.some(function (g) { return b.t >= g[0] && b.t <= g[1]; });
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
    if (isDamperBoard()) {
      camYaw = 0.025;
      camPitch = 0.055;
      camDist = damperOverviewDistance();
    }
    panOffset.set(0, 0, 0);
    updateDetailCables();
    updateCamera();
    updateDetailToolbar();
  }

  root.FAWired.Stage3D = {
    init: init,
    renderScene: renderScene,
    collectLessonTopology: collectLessonTopology,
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
