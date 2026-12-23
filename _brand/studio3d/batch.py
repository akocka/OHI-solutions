from st import *
import sys,os
Q=float(sys.argv[1]);SM=int(sys.argv[2]);ONLY=sys.argv[3:] 
def R(w,h):return (int(w*Q)//2*2,int(h*Q)//2*2)
def gobo(x0,y,z0,bars=3,w=3.6,h=3.2):
    b=mat('b','#111111')
    L=[box((.07,.05,h),(x0-w/2+w*i/bars,y,z0),b) for i in range(bars+1)]
    L+=[box((w,.05,.07),(x0,y,z0-h/2+h*i/2),b) for i in range(3)]
    for o in L:o.visible_camera=False
def leaves(loc,sc,rot=0):
    e=load('DiffuseTransmissionPlant',loc,rot,sc);return e
def room(wall,floor,wood=True,y=.72):
    plane((14,6),(0,y,3),(90,0,0),mat('wall',wall,.95,.04,3,bump=.12));plane((14,12),(0,y-6,0),(0,0,0),mat('fl',floor,.42,.32 if wood else .06,3,bump=.06,wood=wood))
S={}
def shot(n):
    def d(f):S[n]=f;return f
    return d
@shot('interior-1')
def _(n):
    reset();world('#B9CCE0',.4);room('#6A7458','#8A6343');load('SheenWoodLeatherSofa',(0,.12,0));leaves((1.95,.2,0),1.55,30);gobo(-2.9,-2.7,2.0);sun((-4,-4,3.2),(0,0,.6),5.5);area((3,-4,3),(0,0,.5),3,70,'#DDE8FF');shoot(n,(-.3,-6.2,1.25),(.1,0,1.18),42,R(1800,1125),SM)
@shot('interior-2')
def _(n):
    reset();world('#C9D6E6',.5);room('#C98F6B','#B9A58C',False);load('SheenChair',(0,0,0),-28,1);gobo(-1.9,-1.7,1.5,2,2.4,2.4);sun((-3.4,-3.2,2.9),(0,0,.5),5);area((2,-3,2),(0,0,.4),2,30);shoot(n,(.35,-2.5,.85),(0,0,.46),52,R(1000,1250),SM)
@shot('interior-3')
def _(n):
    reset();world('#D7DEE8',.5);room('#D8C3A5','#7B4F33');load('GlamVelvetSofa',(0,-.15,0),0,1,('GlamVelvetSofa_fabric','GlamVelvetSofa_fabric_navy'));load('LightsPunctualLamp',(-1.75,.1,0),20,.95);load('SpecularSilkPouf',(1.0,-1.35,0),0,1.2);sun((5,-4,3.4),(0,0,.4),4.2);area((-3,-3,2.4),(0,0,.4),2,50,'#FFE2BE');shoot(n,(.9,-5,1.25),(.0,0,.72),40,R(1800,1125),SM)
@shot('interior-4')
def _(n):
    reset();world('#C9D6E6',.35);room('#6A7458','#8A6343');load('SheenWoodLeatherSofa',(0,.12,0));sun((-4,-3.2,2.4),(0,0,.6),5.5);area((3,-3,2),(0,0,.5),2,40,'#DDE8FF');shoot(n,(-1.9,-1.45,1.15),(-.75,.05,.6),62,R(1000,1250),SM,f=2.8,focus=(-.8,-.1,.62))
def cup(wall,top,noise=.25):
    reset();world('#BFD0E4',.35);plane((3,2),(0,.5,.8),(90,0,0),mat('w',wall,.95,.05,8));plane((3,3),(0,-.8,0),(0,0,0),mat('t',top,.38,noise,14,bump=.05));load('DiffuseTransmissionTeacup',(0,0,0),35,1);bpy.ops.mesh.primitive_circle_add(vertices=64,radius=.0385,fill_type='NGON',location=(0,0,.0555));bpy.context.object.data.materials.append(mat('cof','#2A1206',.06))
@shot('cafea-1')
def _(n):
    cup('#24382E','#B9B0A2');leaves((-.62,-.42,0),.55,60);sun((-.9,-.55,.62),(0,0,.03),6,ang=1.6);area((.6,-.6,.5),(0,0,.03),.4,1.1,'#CFE0FF');shoot(n,(.02,-.78,.26),(-.085,.0,.075),62,R(1800,1125),SM,f=4,focus=(0,0,.05))
@shot('cafea-2')
def _(n):
    cup('#24382E','#B9B0A2');leaves((-.36,.30,0),.5,10);sun((-.8,-.2,.62),(0,0,.03),6,ang=1.4);area((.6,-.6,.5),(0,0,.03),.4,.8);shoot(n,(.05,-.23,.5),(.0,-.005,.03),58,R(1000,1250),SM,f=5)
@shot('cafea-3')
def _(n):
    cup('#C85A2C','#C85A2C',.05);sun((-1,-.5,.7),(0,0,.03),5,ang=.6);area((.6,-.6,.5),(0,0,.03),.4,1.4,'#FFE0C8');shoot(n,(0,-.62,.1),(0,0,.05),58,R(1000,1250),SM,f=5)
def vase(wall,top):
    reset();world('#DCE6F2',.5);plane((4,3),(0,.42,1),(90,0,0),mat('w',wall,.95,.03,6));plane((4,3),(0,-1.05,0),(0,0,0),mat('t',top,.55,.05,6));e=load('GlassVaseFlowers',(-.108,0,0));bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.type=='MESH' and o.name[0]!='p' or o.type=='MESH' and o.parent]:
        if o.type=='MESH' and sum((o.matrix_world@Vector(c)).x for c in o.bound_box)/8<-.05 and max(o.dimensions)<.4:bpy.data.objects.remove(o)
    bpy.context.scene.cycles.max_bounces=20;bpy.context.scene.cycles.transmission_bounces=20;bpy.context.scene.cycles.glossy_bounces=10
@shot('flori-1')
def _(n):
    vase('#9DB4C8','#E8E0D4');gobo(-1.0,-.7,.7,2,1.1,1.3);sun((-1,-.75,.72),(0,0,.1),4.6,ang=.7);area((.8,-.7,.7),(0,0,.1),.5,1.6);shoot(n,(.02,-.8,.18),(-.1,0,.115),62,R(1800,1125),SM,f=5.6,focus=(0,0,.12))
@shot('flori-2')
def _(n):
    vase('#6E2E3A','#6E2E3A');sun((-1,-.7,.75),(0,0,.1),5,ang=.8);area((.8,-.7,.7),(0,0,.1),.5,1.6,'#FFD9D0');shoot(n,(.05,-.5,.22),(0,0,.125),70,R(1000,1250),SM,f=3.2,focus=(0,-.02,.14))
@shot('flori-3')
def _(n):
    vase('#E4B7A0','#F1E4D8');sun((1,-.7,.6),(0,0,.1),4.4,ang=.5);area((-.8,-.7,.7),(0,0,.1),.5,1.6);shoot(n,(-.04,-.62,.13),(.0,0,.11),62,R(1000,1250),SM,f=5.6)
def car():
    reset();world('#0C1018',.35);plane((60,60),(0,0,-.16),(0,0,0),mat('f','#17191E',.2,.2,2,bump=.02));load('CarConcept')
@shot('auto-1')
def _(n):
    car();area((.6,2.6,3.6),(0,0,.3),4.5,520,sy=2);area((-3.4,-1,3.6),(0,0,.4),.5,330,sy=6);area((-6,-2,1.7),(0,-.4,.5),.7,260,'#FFC79C',sy=5);area((5,3,1.7),(0,0,.5),.8,260,'#9CC4FF',sy=5);area((-1,-8,2),(0,-2,.3),5,130,'#ffffff',sy=1);shoot(n,(-4.4,-6.0,1.0),(-.05,-.1,.62),56,R(1800,1125),SM)
@shot('auto-2')
def _(n):
    car();area((-3.2,0,3.4),(0,0,.4),.7,520,sy=7);area((-6,-5,2),(0,-.4,.5),2,200,'#FFC79C',sy=2);area((4,3,2),(0,0,.5),.8,240,'#9CC4FF',sy=5);shoot(n,(-8.2,-.3,.75),(0,-.15,.5),52,R(1800,1000),SM)
@shot('auto-3')
def _(n):
    car();area((-1.6,-2,3.2),(0,-1,.2),2,300,sy=4);area((-4,-4,1.2),(-.6,-1.4,.4),1.4,120,'#FFC79C');shoot(n,(-3.1,-3.6,.62),(-.95,-1.35,.32),68,R(1000,1250),SM,f=2.8)
def shoe(c):
    reset();world('#ffffff',.3);m=mat('c',c,.75);plane((6,6),(0,0,0),(0,0,0),m);plane((6,4),(0,1.1,1.9),(90,0,0),m)
@shot('pantofi-1')
def _(n):
    shoe('#E0592B');load('MaterialsVariantsShoe',(.05,0,0),20);area((-.6,-.5,.9),(0,0,.05),.3,11);area((.9,-.2,.4),(0,0,.05),.5,3,'#FFD0A8');shoot(n,(-.12,-.86,.24),(-.01,0,.095),58,R(1800,1125),SM,f=6)
@shot('pantofi-2')
def _(n):
    shoe('#1F6F78');load('MaterialsVariantsShoe',(0,0,0),75);sun((-.8,-.4,.8),(0,0,.05),4,ang=.7);area((.8,-.6,.6),(0,0,.05),.5,3);shoot(n,(-.02,-.62,.44),(0,0,.05),58,R(1000,1250),SM,f=6)
@shot('pantofi-3')
def _(n):
    shoe('#E9E2D6');load('MaterialsVariantsShoe',(0,0,0),-32);sun((-.9,-.6,.6),(0,0,.05),4,ang=.5);area((.8,-.6,.6),(0,0,.05),.5,2);shoot(n,(.0,-.6,.16),(0,0,.06),58,R(1000,1250),SM,f=6)
for n,f in S.items():
    if ONLY and n not in ONLY:continue
    f(n)
