/* Flat mounting-board wiring for the dual damper assembly. */
(function (FA) {
  'use strict';

  var plane = 0.045;
  function align(group, terminal, level) {
    var p = terminal.getWorldPosition(new THREE.Vector3());
    if (group.parent) group.parent.worldToLocal(p);
    group.position.z += level - p.z;
  }

  function compact(points) {
    var result = [];
    points.forEach(function (p) {
      if (!result.length || result[result.length - 1].distanceToSquared(p) > 1e-10) result.push(p.clone());
    });
    return result;
  }

  function riser(points, i, step) {
    var a = points[i], b = points[i + step];
    return points.length > 3 && b && Math.hypot(b.x - a.x, b.y - a.y) < 1e-6 && Math.abs(b.z - a.z) > 1e-6;
  }

  // Give each conductor its own approach to a shared screw. The fan starts at the screw.
  function fanTerminals(routes) {
    var landings = new Map();
    routes.forEach(function (route) {
      [false, true].forEach(function (last) {
        var points = route.points, i = last ? points.length - 1 : 0, step = last ? -1 : 1;
        // A pin off the board plane first rises straight to it; fan out from that riser.
        if (riser(points, i, step)) i += step;
        var tip = points[i], next = points[i + step];
        var dir = next.clone().sub(tip).normalize();
        var key = [tip.x.toFixed(4), tip.y.toFixed(4), Math.round(dir.x * 12), Math.round(dir.y * 12)].join('/');
        if (!landings.has(key)) landings.set(key, []);
        landings.get(key).push({ route: route, last: last, dir: dir });
      });
    });
    landings.forEach(function (leads) {
      if (leads.length < 2) return;
      // Sort by the following bend, so the leads do not cross when they diverge.
      var normal = new THREE.Vector3(-leads[0].dir.y, leads[0].dir.x, 0);
      function side(lead) {
        var p = lead.route.points;
        return p[lead.last ? Math.max(0, p.length - 3) : Math.min(2, p.length - 1)].dot(normal);
      }
      leads.sort(function (a,b) { return side(a) - side(b) || a.route.key.localeCompare(b.route.key); });
      leads.forEach(function (lead, index) {
        var points = lead.route.points;
        if (lead.last) points.reverse();
        var b = riser(points, 0, 1) ? 1 : 0;
        var tip = points[b], turn = points[b + 1], span = tip.distanceTo(turn);
        var offset = (index - (leads.length - 1) / 2) * 0.059;
        var shoulder = tip.clone().lerp(turn, Math.min(0.40, 0.072 / span)).addScaledVector(normal, offset);
        if (points.length > b + 2) turn.addScaledVector(normal, offset);
        points.splice(b + 1, 0, shoulder);
        if (lead.last) points.reverse();
      });
    });
  }

  // Intersect the actual rounded routes in the board plane. A sweep keeps the
  // comparison local, including on short fan-outs and on hand-drawn connections.
  function crossings(routes, visit) {
    var segments = [], active = [], eps = 1e-7;
    routes.forEach(function (route) {
      var curve = route.curve;
      var count = Math.max(12, Math.ceil(curve.getLength() / 0.026));
      var a = curve.getPointAt(0);
      for (var i = 1; i <= count; i++) {
        var b = curve.getPointAt(i / count);
        segments.push({ route: route, a: a, x: b.x-a.x, y: b.y-a.y, left: Math.min(a.x,b.x),
          right: Math.max(a.x,b.x), low: Math.min(a.y,b.y), high: Math.max(a.y,b.y), index: i-1, count: count });
        a = b;
      }
    });
    segments.sort(function (a,b) { return a.left - b.left; });
    segments.forEach(function (s) {
      active = active.filter(function (t) { return t.right >= s.left - eps; });
      active.forEach(function (t) {
        if (s.route === t.route || s.low > t.high + eps || t.low > s.high + eps) return;
        var det = s.x*t.y - s.y*t.x;
        if (Math.abs(det) < 1e-10) return;
        var dx = t.a.x-s.a.x, dy = t.a.y-s.a.y;
        var u = (dx*t.y - dy*t.x)/det, v = (dx*s.y - dy*s.x)/det;
        if (u < -eps || u > 1+eps || v < -eps || v > 1+eps) return;
        var p = (s.index+u)/s.count, q = (t.index+v)/t.count;
        if ((p < eps || p > 1-eps) && (q < eps || q > 1-eps)) return;
        visit(s, p, t, q);
      });
      active.push(s);
    });
  }

  function mergeIntervals(intervals) {
    var merged = [];
    intervals.sort(function (a,b) { return a[0]-b[0]; }).forEach(function (interval) {
      var prev = merged[merged.length-1];
      if (prev && interval[0] <= prev[1]) prev[1] = Math.max(prev[1], interval[1]);
      else merged.push(interval.slice());
    });
    return merged;
  }

  class JumpCurve extends THREE.Curve {
    constructor(base, jumps) {
      super();
      this.base = base;
      this.jumps = jumps;
      this.arcLengthDivisions = Math.max(240, Math.ceil(base.getLength() / 0.004));
    }
    getPoint(t, out) {
      var p = this.base.getPoint(t, out);
      var jump = this.jumps.find(function (j) { return t > j.lo && t < j.hi; });
      if (jump) {
        var u = (t - jump.lo) / (jump.hi - jump.lo);
        p.addScaledVector(jump.normal, jump.height * Math.sin(Math.PI * u) ** 2);
      }
      return p;
    }
  }

  function plan(routes, round) {
    routes.forEach(function (r) { r.points = compact(r.points); r.marks = []; r.gaps = []; });
    fanTerminals(routes);
    routes.forEach(function (r) { r.curve = round(r.points); r.length = r.curve.getLength(); });
    crossings(routes, function (s, u, t, v) {
      function priority(seg, at) {
        var edge = Math.min(at, 1-at) * seg.route.length;
        var horizontal = Math.abs(seg.x) / Math.hypot(seg.x, seg.y);
        return Math.min(1, edge / 0.075) * 2 + horizontal;
      }
      var delta = priority(s,u) - priority(t,v);
      var over = Math.abs(delta) < 1e-5 ? s.route.key < t.route.key : delta > 0;
      var r = over ? s.route : t.route, at = over ? u : v;
      var half = Math.min(0.060 / r.length, at * 0.70, (1-at) * 0.70);
      if (half > 0.0001) r.marks.push([at-half, at+half]);
    });
    routes.forEach(function (r) {
      var base = r.curve;
      var jumps = mergeIntervals(r.marks).map(function (interval) {
        var mid = (interval[0]+interval[1])/2;
        // The bridge rises off the board (Z), so the wire keeps its X/Y course and simply passes over the other one.
        var normal = new THREE.Vector3(0, 0, 1);
        return { lo: interval[0], hi: interval[1], normal: normal,
          height: Math.max(0.034, Math.min(0.05, (interval[1]-interval[0]) * r.length * 0.45)) };
      });
      if (jumps.length) r.curve = new JumpCurve(base, jumps);
      r.jumps = jumps;
    });
    // No gaps are cut: every conductor stays continuous; the Z bridge alone shows that it is not joined.
    routes.forEach(function (r) { r.gaps = mergeIntervals(r.gaps); });
  }

  function cutGaps(tube, intervals) {
    if (!intervals.length) return;
    var count = tube.parameters.tubularSegments, stride = 6 * tube.parameters.radialSegments;
    var original = tube.index.array, kept = [];
    for (var i=0; i<count; i++) {
      var t = (i+0.5)/count;
      if (!intervals.some(function (g) { return t >= g[0] && t <= g[1]; })) {
        for (var j=i*stride; j<(i+1)*stride; j++) kept.push(original[j]);
      }
    }
    tube.setIndex(kept);
  }

  FA.DamperWiring = { plane: plane, align: align, plan: plan, cutGaps: cutGaps };
})(window.FAWired);

