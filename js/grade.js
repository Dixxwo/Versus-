// étalonnage commun à toutes les scènes 3D (dernier passage, lumière linéaire, avant la courbe ACES) : contraste doux autour des gris moyens,
// ombres un peu froides, hautes lumières un peu chaudes. L'interface HTML n'est jamais touchée : elle est posée par-dessus le canvas.
export const GRADE = `vec3 gr(vec3 z){float l=dot(z,vec3(.2126,.7152,.0722))+1e-5,c=.19*pow(l/.16,1.13);z*=c/l;z=mix(vec3(c),z,1.07);return max(z*mix(vec3(.93,.98,1.09),vec3(1.035,1.,.945),smoothstep(.015,.42,c)),0.);}`;
