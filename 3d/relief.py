# cartes de matière des plateaux : relief (normal map) + métal, avec la même scène et la même caméra que le décor. rel.py <dossier de board.py> <échelle>
import sys
d,sc_=sys.argv[1],sys.argv[2]; s=open(f'{d}/board.py').read(); sys.argv=['board.py','rel',sc_,'24']
a="sc.view_layers[0].use_pass_position=True"; assert a in s
s=s.replace(a,"vl=sc.view_layers[0]; vl.use_pass_normal=True; vl.use_pass_glossy_color=True").replace("C.use_denoising=True","C.use_denoising=False").replace("C.max_bounces=6","C.max_bounces=1")
exec(compile(s,'board.py','exec'))
