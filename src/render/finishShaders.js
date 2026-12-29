// Shaders of the finish of the picture (finish.js). The alpha of the scene tells who takes part in the shade of corners:
// 1 solid things, one half what is thin like grass (it takes the shade of houses, but gives none), 0 nothing: labels, smoke, what lies above everything.

export const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

const PACK = `
vec3 packZ( float z ) { vec3 e = fract( z * vec3( 1.0, 255.0, 65025.0 ) ); e -= e.yzz * vec3( 1.0 / 255.0, 1.0 / 255.0, 0.0 ); return e; }
float unpackZ( vec3 e ) { return dot( e, vec3( 1.0, 1.0 / 255.0, 1.0 / 65025.0 ) ); }`;
const LINEAR = 'float linear( float d ) { return uNearFar.x * uNearFar.y / ( uNearFar.y - d * ( uNearFar.y - uNearFar.x ) ); }';

/** Distance in metres and share in one small picture: the shade reads it many times. Beyond uReach everything counts as far away. */
export const PREPARE = `
uniform sampler2D tDepth; uniform sampler2D tScene; uniform vec2 uNearFar; uniform vec2 uPx; uniform float uReach; varying vec2 vUv;
${PACK}
${LINEAR}
void main() {
  // At half the size vUv lies on the corner of four points, and rounding takes another one from row to row: level ground gets lines. So always the same one
  ivec2 q = ivec2( floor( gl_FragCoord.xy ) * floor( vec2( textureSize( tDepth, 0 ) ) * uPx + 0.5 ) );
  gl_FragColor = vec4( packZ( min( linear( texelFetch( tDepth, q, 0 ).x ) / uReach, 0.9999 ) ), texelFetch( tScene, q, 0 ).a );
}`;

/** Shade in corners. Two sizes: folds and faces, houses on the ground. */
export const SHADE = `
uniform sampler2D tNear; uniform vec2 uTan; uniform vec2 uPx; uniform vec3 uUp; uniform float uReach; varying vec2 vUv;
${PACK}
// The distance belongs to the middle of a point of the small picture, so the place has to as well. Otherwise level ground gets lines across the picture
vec4 at( vec2 p ) { p = ( floor( p / uPx ) + 0.5 ) * uPx; vec4 t = texture2D( tNear, p ); float z = unpackZ( t.rgb ) * uReach; return vec4( ( p * 2.0 - 1.0 ) * uTan * z, z, t.a ); }
void main() {
  vec4 me = at( vUv ); vec3 p = me.xyz;
  if ( p.z > uReach * 0.98 || me.w < 0.1 ) { gl_FragColor = vec4( 1.0 ); return; }
  // The nearer neighbour on each side, so that edges stay clean
  vec4 r = at( vUv + vec2( uPx.x, 0.0 ) ), l = at( vUv - vec2( uPx.x, 0.0 ) ), u = at( vUv + vec2( 0.0, uPx.y ) ), d = at( vUv - vec2( 0.0, uPx.y ) );
  vec3 h = abs( r.z - p.z ) < abs( l.z - p.z ) ? r.xyz - p : p - l.xyz, v = abs( u.z - p.z ) < abs( d.z - p.z ) ? u.xyz - p : p - d.xyz, n = normalize( cross( v, h ) );
  if ( dot( n, p ) > 0.0 ) n = - n;
  // Blades have no useful side: grass and the ground between it count as level ground
  float thin = 1.0 - smoothstep( 0.6, 0.95, min( me.w, min( min( r.w, l.w ), min( u.w, d.w ) ) ) );
  n = normalize( mix( n, uUp, thin ) );
  // 16 turns in a square of 4 × 4, which the next pass averages exactly: no grain, nothing crawls
  vec2 g = mod( gl_FragCoord.xy, 4.0 ); float turn = ( mod( g.x * 4.0 + g.y * 9.0 + floor( g.x * 0.5 ) * 2.0, 16.0 ) + 0.5 ) / 16.0, shade = 0.0;
  for ( int k = 0; k < 2; k ++ ) {
    if ( k == 0 && thin > 0.5 ) continue;
    float R = k == 0 ? clamp( p.z * 0.014, 0.035, 0.5 ) : clamp( p.z * 0.05, 0.22, 2.4 ), sum = 0.0;
    vec2 reach = min( vec2( R / p.z ) * 0.5 / uTan, vec2( 0.14 ) );
    for ( int i = 0; i < TAPS; i ++ ) {
      float a = ( turn + float( i ) ) * 2.39996 + turn * 6.2831, s = sqrt( ( float( i ) + turn ) / float( TAPS ) );
      vec4 o = at( vUv + vec2( cos( a ), sin( a ) ) * s * reach ); vec3 w = o.xyz - p;
      float q = dot( w, w ), solid = smoothstep( 0.6, 0.95, o.w );
      sum += solid * max( 0.0, dot( w, n ) / sqrt( q + 1e-6 ) - 0.14 ) * ( 1.0 - smoothstep( R * R * 0.4, R * R * 2.2, q ) );
    }
    shade += sum / float( TAPS ) * ( k == 0 ? 0.7 : 1.9 );
  }
  gl_FragColor = vec4( vec3( exp( - 1.25 * shade ) ), 1.0 );
}`;

/** Exactly one square of the turns, only over things at the same distance */
export const SMOOTH = `
uniform sampler2D tNear; uniform sampler2D tShade; uniform vec2 uPx; uniform float uReach; varying vec2 vUv;
${PACK}
void main() {
  float z = unpackZ( texture2D( tNear, vUv ).rgb ), sum = 0.0, all = 0.0;
  for ( int y = -2; y < 2; y ++ ) for ( int x = -2; x < 2; x ++ ) {
    vec2 q = vUv + ( vec2( float( x ), float( y ) ) ) * uPx;
    float w = max( 0.0, 1.0 - abs( unpackZ( texture2D( tNear, q ).rgb ) - z ) / ( 0.03 * z + 0.02 / uReach ) ) + 1e-4;
    sum += texture2D( tShade, q ).r * w; all += w;
  }
  gl_FragColor = vec4( vec3( sum / all ), 1.0 );
}`;

/** What shines, a quarter of the size: four reads cover all pixels, so that small lights do not blink. Warm light counts early, the sky little. */
export const BRIGHT = `
uniform sampler2D tFrom; uniform sampler2D tDepth; uniform vec2 uPx; uniform float uEvil; varying vec2 vUv;
vec3 shine( vec2 p ) {
  vec3 c = texture2D( tFrom, p ).rgb; float most = max( c.r, max( c.g, c.b ) );
  float warm = smoothstep( 0.34, 0.6, c.r - c.b ) * smoothstep( 0.62, 0.92, c.r );
  return c * max( smoothstep( mix( 0.80, 0.70, uEvil ), 1.0, most ) * mix( 1.0, 0.45, uEvil ), warm * uEvil );
}
void main() {
  vec3 c = shine( vUv + uPx * vec2( -1.0, -1.0 ) ) + shine( vUv + uPx * vec2( 1.0, -1.0 ) ) + shine( vUv + uPx * vec2( -1.0, 1.0 ) ) + shine( vUv + uPx * vec2( 1.0, 1.0 ) );
  gl_FragColor = vec4( c * 0.25 * ( texture2D( tDepth, vUv ).x > 0.99999 ? 0.3 : 1.0 ), 1.0 );
}`;
export const SPREAD = `
uniform sampler2D tFrom; uniform vec2 uDir; varying vec2 vUv;
void main() {
  vec3 sum = vec3( 0.0 ); float all = 0.0;
  for ( int i = -6; i <= 6; i ++ ) { float w = exp( - float( i * i ) / 13.0 ); sum += texture2D( tFrom, vUv + uDir * float( i ) ).rgb * w; all += w; }
  gl_FragColor = vec4( sum / all, 1.0 );
}`;

/** Everything together. Parts that are off cost nothing (defines SHADE, GLOW, TONE). */
export const LAST = `
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tNear; uniform sampler2D tShade; uniform sampler2D tGlow;
uniform vec2 uNearFar; uniform vec2 uPx; uniform float uReach; uniform float uFogFar; uniform float uEvil; uniform float uNight; uniform float uGold; varying vec2 vUv;
${PACK}
${LINEAR}
void main() {
  vec4 s = texture2D( tScene, vUv ); vec3 c = s.rgb; float lum = dot( c, vec3( 0.3, 0.6, 0.1 ) );
#ifdef SHADE
  // The four nearest points of the smaller shade, by distance: no pale rims around things
  float z = linear( texture2D( tDepth, vUv ).x ); vec2 f = vUv / uPx - 0.5, i = floor( f ); f -= i; float sum = 0.0, all = 0.0;
  for ( int k = 0; k < 4; k ++ ) {
    vec2 o = vec2( mod( float( k ), 2.0 ), floor( float( k ) * 0.5 ) ), q = ( i + o + 0.5 ) * uPx, b = mix( 1.0 - f, f, o );
    float w = ( b.x * b.y + 0.02 ) * ( max( 0.0, 1.0 - abs( unpackZ( texture2D( tNear, q ).rgb ) * uReach - z ) / ( 0.04 * z + 0.03 ) ) + 1e-3 );
    sum += texture2D( tShade, q ).r * w; all += w;
  }
  float ao = mix( 1.0, sum / all, smoothstep( 0.02, 0.4, s.a ) * ( 1.0 - smoothstep( 0.22, 0.62, z / uFogFar ) ) );
  ao = mix( ao, 1.0, 0.65 * smoothstep( 0.72, 1.0, lum ) ); // what shines stays bright
  // Shade takes on colour: warm brown when good, without colour when evil
  c *= mix( mix( vec3( 0.26, 0.17, 0.14 ), vec3( 0.30, 0.305, 0.30 ), uEvil ), vec3( 1.0 ), ao );
#endif
#ifdef GLOW
  c = 1.0 - ( 1.0 - c ) * ( 1.0 - min( texture2D( tGlow, vUv ).rgb * mix( vec3( 0.34, 0.29, 0.20 ), vec3( 1.7, 1.2, 0.65 ), uEvil ), 1.0 ) );
#endif
#ifdef TONE
  lum = dot( c, vec3( 0.3, 0.6, 0.1 ) );
  // Good: golden lights, rich colours. Evil: harder, darks deep, warm light keeps all its colour, everything else a little less
  float warm = smoothstep( 0.26, 0.5, c.r - c.b );
  c = mix( vec3( lum ), c, mix( 1.10, mix( 0.95, 1.15, warm ), uEvil ) );
  c = mix( c, c * vec3( 1.05, 1.012, 0.955 ) + vec3( 0.010, 0.004, 0.0 ), ( 1.0 - uEvil ) * ( 1.0 - 0.8 * uNight ) * ( 0.6 + 0.4 * uGold ) );
  c += uEvil * warm * smoothstep( 0.55, 0.85, c.r ) * vec3( 0.10, 0.05, 0.0 ); // candles
  vec3 hard = c * c * ( 3.0 - 2.0 * c );
  c = mix( c, hard, mix( 0.20, 0.26, uEvil ) * ( 1.0 - 0.6 * uNight ) );
  c = mix( c, sqrt( c ), 0.10 * uEvil * ( 1.0 - lum ) ); // roofs and walls stay readable
#endif
  // Half a step of noise against bands in the sky
  c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( c, 1.0 );
}`;
