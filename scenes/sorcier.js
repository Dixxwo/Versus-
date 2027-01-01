// Le sorcier d'obsidienne de l'accueil (modèle fabriqué dans Blender : 3d/sorcier). Tissus : positions recomposées ici à chaque image, normales comprises. Pièces dures : un os par sommet.
window.SORCIER = async function (gl, { prog, PJ, NOISE, ENV }) {
  const U = '../img/scenes/sorcier-1', img = async s => { const i = new Image(); i.src = U + s; await i.decode(); return i; };
  const lire = async () => { const r = await fetch(U + '.bin.gz'); if (!r.ok) throw new Error('modèle ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  const [ab, iC, iR, iZ] = await Promise.all([lire(), img('-c.webp'), img('-r.webp'), img('-z.webp')]);
  const lh = new Uint32Array(ab, 0, 1)[0], I = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, lh))), TY = { u2: Uint16Array, u1: Uint8Array, i1: Int8Array, f4: Float32Array }, A = {};
  for (const [k, [o, n, t]] of Object.entries(I.t)) A[k] = new TY[t](ab, 4 + lh + o, n);
  const nc = I.g.reduce((s, g) => s + g[5], 0), an = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (im, srgb) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const TX = [tex(iC, 1), tex(iR), tex(iZ)]; gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
  // repère Blender (z haut, regarde -y), en miroir : le bâton passe à droite de l'écran, loin du nom du joueur
  const VS = d => PJ + `layout(location=0)in vec3 p;layout(location=1)in vec3 m;layout(location=2)in vec2 a;layout(location=3)in vec2 b;layout(location=4)in vec2 e;layout(location=5)in vec3 f;${d ? 'layout(location=6)in float k;uniform vec4 B[' + I.nb * 3 + '];' : ''}
    uniform mat3 M;uniform vec3 O,lo,hi;uniform float s;out vec2 ua,ub;out vec3 n,w,l;out vec2 ao;out vec3 vi;void main(){vec3 q=mix(lo,hi,p),r=m;${d ? 'int i=int(k+.5)*3;vec4 h=vec4(q,1.);q=vec3(dot(B[i],h),dot(B[i+1],h),dot(B[i+2],h));r=vec3(dot(B[i].xyz,r),dot(B[i+1].xyz,r),dot(B[i+2].xyz,r));' : ''}
    l=q;w=M*(vec3(-q.x,q.z,-q.y)*s)+O;n=M*vec3(-r.x,r.z,-r.y);ua=a;ub=b;ao=e;vi=f;gl_Position=pj(w);}`;
  const FS = d => NOISE + ENV + `in vec2 ua,ub;in vec3 n,w,l;in vec2 ao;in vec3 vi;out vec4 o;uniform sampler2D C,R,Z;uniform float al,t,gw,fc,so;uniform vec3 tn,fl,fr,hp,hc,dc,PL,PR;
    vec3 lum(vec3 N,vec3 V,vec3 L,vec3 k,vec3 df,vec3 f0,float a){float nl=max(dot(N,L),0.),nv=max(dot(N,V),.05);vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),a2=a*a,q=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*q*q),g=.25/mix(nl*nv*2.+.001,nl+nv,.5+.5*a);vec3 F=f0+(1.-f0)*pow(1.-clamp(dot(H,V),0.,1.),5.);return k*nl*(df+min(D*g,14.)*F);}
    void main(){bool fa=${d ? 'true' : 'gl_FrontFacing'};vec2 u=fa?ua:ub;vec3 z=texture(Z,u).xyz;${d ? '' : 'if(z.z<.27)discard;'}
      float re=l.z*.30+ns(l.xy*9.+l.z*4.)*.16+ns(l.xz*31.)*.09,ds=al*1.06-re;if(ds<0.)discard;float fe=smoothstep(.040,.0,ds)*step(al,.999);
      vec3 V=normalize(-w),G=normalize(n)*(fa?1.:-1.);${d ? 'if(dot(G,V)<-.12)G=-G;' : ''}
      vec3 x=dFdx(w),y=dFdy(w);vec2 ux=dFdx(u),uy=dFdy(u);vec3 c1=cross(y,G),c2=cross(G,x),T=c1*ux.x+c2*uy.x,B=c1*ux.y+c2*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));vec2 nm=z.xy*2.-1.;vec3 N=normalize((T*nm.x+B*nm.y)*iv*${d ? '1.' : '1.6'}+G*sqrt(max(.05,1.-dot(nm,nm))));
      float nv=dot(N,V);if(nv<.02)N=normalize(N+V*(.04-nv));nv=clamp(dot(N,V),.02,1.);
      vec3 A=texture(C,u).rgb,q=texture(R,u).xyz;float me=q.z,ro=clamp(q.y,.08,1.),a=max(ro*ro,.012),oc=q.x*mix(1.,fa?ao.x:ao.y,.92);oc*=oc*.35+.65;vec3 df=A*(1.-me),f0=mix(vec3(${d ? '.055' : '.035'}),A,me),r=reflect(-V,N);vec3 vs=mix(vec3(oc),vi,so);
      vec3 K=normalize(vec3(-.42,.78,.62)),dl=PL-w,dr=PR-w;float il=1./(.25+dot(dl,dl)),ir=1./(.25+dot(dr,dr));
      vec3 c=lum(N,V,K,vec3(2.15,2.,1.78)*tn*vs.x,df,f0,a)+lum(N,V,normalize(dl),fl*il*vs.y,df,f0,a)+lum(N,V,normalize(dr),fr*ir*vs.z,df,f0,a);
      // grand anneau d'or derrière lui : liseré ; sceau sous lui : lueur montante
      c+=lum(N,V,normalize(vec3(.55*sign(N.x),.45,-.75)),vec3(3.2,1.9,.85)*tn*oc,df,f0,max(a,.12))+(df+f0*.4)*vec3(.62,.38,.13)*max(.25-N.y*.75,0.)*oc*smoothstep(1.3,.0,l.z)*fc;
      vec3 dh=hp-w;float ih=1./(.02+dot(dh,dh));c+=lum(N,V,normalize(dh),hc*ih*(.35+.65*oc),df,f0,max(a,.06));
      c+=df*mix(vec3(.075,.052,.040),vec3(.22,.20,.215),N.y*.5+.5)*tn*oc;
      vec3 E=mix(env(r,0.),mix(vec3(.10,.07,.05),vec3(.62,.52,.42),smoothstep(-.7,.9,r.y+r.x*-.3)),smoothstep(.12,.55,ro));vec3 F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);c+=E*F*mix(1.,oc,.85)*mix(vec3(1.),tn,.6)*${d ? '1.05' : '.8'};
      ${d ? '' : 'c+=df*pow(1.-nv,3.)*.8*oc;'}
      float em=clamp(z.z*2.-1.,0.,1.);em=em*em;c+=em*(A*.4+vec3(1.,.33,.05))*vec3(3.4,2.6,2.2)*(.85+.25*sin(t*1.7+l.z*5.))*(1.+gw*1.6);
      c+=dc*gw*pow(1.-nv,2.5)*.35;c=mix(c,vec3(4.2,1.6,.28),fe);o=vec4(c,1.);}`;
  const P = [prog(VS(0), FS(0)), prog(VS(1), FS(1))];
  const vbo = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use || gl.STATIC_DRAW); return b; }, at = (l, n, t, norm, st = 0, o = 0) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, st, o); }, ibo = d => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); };
  const n = I.nv, buf = new Float32Array(n * 6), px = [0, 1, 2].map(() => new Float32Array(n)), mu = [0, 1, 2].map(a => Float32Array.from({ length: n }, (_, i) => I.lo[a] + (I.hi[a] - I.lo[a]) * A.mu[i * 3 + a] / 65535));
  const V0 = gl.createVertexArray(), V1 = gl.createVertexArray(); gl.bindVertexArray(V0); const dyn = vbo(buf.byteLength, gl.DYNAMIC_DRAW); at(0, 3, gl.FLOAT, false, 24); at(1, 3, gl.FLOAT, false, 24, 12); vbo(A.t0); at(2, 2, gl.UNSIGNED_SHORT, true); vbo(A.t1); at(3, 2, gl.UNSIGNED_SHORT, true); vbo(A.to); at(4, 2, gl.UNSIGNED_BYTE, true, 5); at(5, 3, gl.UNSIGNED_BYTE, true, 5, 2); ibo(A.ti);
  gl.bindVertexArray(V1); vbo(A.dp); at(0, 3, gl.UNSIGNED_SHORT, true); vbo(A.dn); at(1, 3, gl.BYTE, true); vbo(A.du); at(2, 2, gl.UNSIGNED_SHORT, true); at(3, 2, gl.UNSIGNED_SHORT, true); vbo(A.dk); at(6, 1, gl.UNSIGNED_BYTE, false); vbo(A.dd); at(4, 2, gl.UNSIGNED_BYTE, true, 4); at(5, 3, gl.UNSIGNED_BYTE, true, 4, 1); ibo(A.di); gl.bindVertexArray(null);
  // valeur de la boucle à l'instant t (interpolation lisse entre 4 poses)
  const cr = (T, N, w, t, out) => { const f = ((t / I.T) % 1 + 1) % 1 * N, i = f | 0, x = f - i, r = [(i + N - 1) % N * w, i * w, (i + 1) % N * w, (i + 2) % N * w], c = [(-x + 2 * x * x - x * x * x) / 2, (2 - 5 * x * x + 3 * x * x * x) / 2, (x + 4 * x * x - 3 * x * x * x) / 2, (x * x * x - x * x) / 2]; for (let j = 0; j < w; j++) out[j] = T[r[0] + j] * c[0] + T[r[1] + j] * c[1] + T[r[2] + j] * c[2] + T[r[3] + j] * c[3]; return out; };
  const co = new Float32Array(nc), os = new Float32Array(I.nb * 12), Bm = new Float32Array(I.nb * 12);
  function tissus(t) {
    cr(A.ca, I.NF, nc, t, co); for (let a = 0; a < 3; a++) px[a].set(mu[a]); let c = 0, o = 0;
    for (const [i0, h, w, , , K] of I.g) { const m = h * w; for (let k = 0; k < K; k++, c++) for (let a = 0; a < 3; a++, o += m) { const q = co[c], P_ = px[a], S = A.ci; for (let i = 0; i < m; i++) P_[i0 + i] += q * S[o + i]; } }
    const [X, Y, Z] = px;
    for (const [i0, h, w, lp, s] of I.g) for (let r = 0; r < h; r++) for (let j = 0; j < w; j++) {
      const i = i0 + r * w + j, u = r ? i - w : i, d = r < h - 1 ? i + w : i, g = j ? i - 1 : lp ? i + w - 2 : i, e = j < w - 1 ? i + 1 : lp ? i - w + 2 : i;
      const ax = X[d] - X[u], ay = Y[d] - Y[u], az = Z[d] - Z[u], bx = X[e] - X[g], by = Y[e] - Y[g], bz = Z[e] - Z[g], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = s / (Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9), b = i * 6;
      buf[b] = X[i]; buf[b + 1] = Y[i]; buf[b + 2] = Z[i]; buf[b + 3] = nx * L; buf[b + 4] = ny * L; buf[b + 5] = nz * L; }
  }
  const pose = t => { cr(A.os, I.NO, I.nb * 12, t, os); for (let b = 0; b < I.nb; b++) for (let r = 0; r < 3; r++) { const o = b * 12; Bm[o + r * 4] = os[o + r * 3]; Bm[o + r * 4 + 1] = os[o + r * 3 + 1]; Bm[o + r * 4 + 2] = os[o + r * 3 + 2]; Bm[o + r * 4 + 3] = os[o + 9 + r]; } };
  // point fixé à un os (main, cristal), dans le repère de la scène
  const point = (b, p, M, O, s) => { const o = b * 12, q = [0, 1, 2].map(r => Bm[o + r * 4] * p[0] + Bm[o + r * 4 + 1] * p[1] + Bm[o + r * 4 + 2] * p[2] + Bm[o + r * 4 + 3]), v = [-q[0] * s, q[2] * s, -q[1] * s]; return [0, 1, 2].map(i => M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2] + O[i]); };
  return { pose, main: (M, O, s) => point(I.mainD, [.655, -.41, 1.475], M, O, s), cristal: (M, O, s) => point(I.crist, [-.60, -.335, 2.29], M, O, s),
    draw(t, o) { tissus(t); gl.frontFace(gl.CW); // miroir : le sens des faces s'inverse
      P.forEach((p, d) => { gl.useProgram(p.p); const u = p.u; TX.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u['CRZ'[i]], i); });
        gl.uniformMatrix3fv(u.M, false, o.M); gl.uniform3fv(u.O, o.O); for (const k of ['tn', 'fl', 'fr', 'hp', 'hc', 'dc', 'PL', 'PR']) gl.uniform3fv(u[k], o[k]); for (const k of ['s', 'al', 'gw', 'fc', 'so']) gl.uniform1f(u[k], o[k]); gl.uniform1f(u.t, t); gl.uniform3fv(u.lo, d ? I.dl : [0, 0, 0]); gl.uniform3fv(u.hi, d ? I.dh : [1, 1, 1]);
        if (d) { gl.uniform4fv(u['B[0]'], Bm); gl.bindVertexArray(V1); gl.drawElements(gl.TRIANGLES, A.di.length, gl.UNSIGNED_SHORT, 0); } else { gl.bindVertexArray(V0); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf); gl.drawElements(gl.TRIANGLES, A.ti.length, gl.UNSIGNED_SHORT, 0); } });
      gl.frontFace(gl.CCW); } };
};
