export const portraitVertex = `
  attribute vec3 aPosition;
  attribute vec2 aUV;
  attribute vec3 aWeights;
  attribute float aSide;
  uniform vec4 uArmPose;
  uniform vec4 uTurn;
  uniform vec2 uFit;
  varying vec2 vUV;
  varying vec3 vPoint;
  varying float vSide;
  varying float vHead;

  vec2 turn(vec2 offset, float angle) {
    float sine = sin(angle);
    float cosine = cos(angle);
    return vec2(cosine * offset.x - sine * offset.y, sine * offset.x + cosine * offset.y);
  }

  vec3 rotatePose(vec3 point, vec2 angles) {
    point.xz = turn(point.xz, -angles.x);
    point.yz = turn(point.yz, angles.y);
    return point;
  }

  void main() {
    const float viewDistance = 2.35;
    vec3 point = aPosition;
    // A frontal camera preserves the original proportions despite the curved surface.
    point.xy *= 1.0 - point.z / viewDistance;

    vec3 wrist = vec3(-0.313, 0.098, -0.025);
    vec3 elbow = vec3(-0.328, -0.117, -0.025);
    vec3 hand = point - wrist;
    hand.xy = turn(hand.xy, uArmPose.y * aWeights.y);
    hand.xz = turn(hand.xz, -uArmPose.z * aWeights.y);
    vec3 forearm = wrist + hand - elbow;
    forearm.yz = turn(forearm.yz, uArmPose.w * aWeights.x);
    forearm.xy = turn(forearm.xy, uArmPose.x * aWeights.x);
    point = elbow + forearm;

    vec3 neck = vec3(-0.01, 0.133, -0.022);
    vec3 body = rotatePose(point, uTurn.xy);
    vec3 head = rotatePose(point - neck, uTurn.zw) + rotatePose(neck, uTurn.xy);
    point = mix(body, head, aWeights.z);

    float w = 1.0 - point.z / viewDistance;
    gl_Position = vec4(point.x * uFit.x, point.y * uFit.y + (0.5 * uFit.y - 1.0) * w, -point.z, w);
    vUV = aUV;
    vPoint = point;
    vSide = aSide;
    vHead = aWeights.z;
  }
`;

export function portraitFragment(surfaceNormals: boolean) {
  return `${surfaceNormals ? '#extension GL_OES_standard_derivatives : enable' : ''}
    precision mediump float;
    varying vec2 vUV;
    varying vec3 vPoint;
    varying float vSide;
    varying float vHead;
    uniform sampler2D uPortrait;
    uniform vec4 uTurn;

    void main() {
      vec4 photo = texture2D(uPortrait, vUV);
      if (photo.a < 0.12) discard;
      vec3 normal = ${surfaceNormals
        ? 'normalize(cross(dFdx(vPoint), dFdy(vPoint)))'
        : 'normalize(vec3(sin(uTurn.x), sin(uTurn.y), 1.0))'};
      float key = max(0.0, dot(normal, normalize(vec3(-0.44, 0.43, 0.79))));
      float rim = pow(1.0 - clamp(normal.z, 0.0, 1.0), 2.0) * smoothstep(-0.4, 0.7, normal.x);
      vec3 lit = photo.rgb * (0.91 + 0.115 * key) + vec3(0.095, 0.073, 0.050) * rim;
      if (vSide < 0.0) {
        // The depth shell uses the cutout material colors without repeating facial details.
        vec3 edgeColor = mix(vec3(0.09, 0.102, 0.124), vec3(0.41, 0.30, 0.237),
          smoothstep(0.06, 0.28, photo.r - photo.b));
        lit = edgeColor * (0.73 + 0.36 * key) + vec3(0.09, 0.065, 0.046) * rim;
      }
      if (vSide > 0.0) lit = mix(lit, photo.rgb, vHead);
      gl_FragColor = vec4(lit, smoothstep(0.2, 0.75, photo.a));
    }
  `;
}
