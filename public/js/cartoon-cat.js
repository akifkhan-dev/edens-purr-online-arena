// The optimized Cartoon Orange Cat export has one uncompressed primitive,
// tightly packed attributes and an embedded JPEG. No extra CDN dependency.
const unit = 2.04;
const ground = .741307;
const point = (x,y,z) => [x*unit,(y+ground)*unit,(z-.055)*unit];
const smooth = THREE.MathUtils.smoothstep;
const template = load().catch(error => {
    console.warn('Using the built-in cat while the model is unavailable.',error);
    return null;
});
export {template};

async function load() {
    const controller = new AbortController();
    const limit=setTimeout(()=>controller.abort(),10000);
    let bytes;
    try {
        const response=await fetch(new URL('../models/cartoon-orange-cat.glb',import.meta.url),{signal:controller.signal});
        if(!response.ok) throw new Error('Cat model HTTP '+response.status);
        bytes=await response.arrayBuffer();
    } finally { clearTimeout(limit); }
    const view=new DataView(bytes);
    if(view.getUint32(0,true)!==0x46546c67) throw new Error('Invalid GLB');
    const end=20+view.getUint32(12,true);
    const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,end-20)));
    const primitive=gltf.meshes[0].primitives[0];
    function chunk(index,Type=Uint8Array){
        const v=gltf.bufferViews[index];
        return new Type(bytes,end+8+(v.byteOffset||0),v.byteLength/Type.BYTES_PER_ELEMENT);
    }
    function attr(id,size,Type=Float32Array){
        const a=gltf.accessors[id];
        const data=chunk(a.bufferView,Type);
        if(data.length!==a.count*size)throw new Error('Unexpected cat attributes');
        return new THREE.BufferAttribute(data,size);
    }
    const geo=new THREE.BufferGeometry();
    for(const [name,key,n] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]])
        geo.setAttribute(name,attr(primitive.attributes[key],n));
    geo.setIndex(attr(primitive.indices,1,Uint16Array));
    weightCat(geo);
    const img=gltf.images[0];
    const url=URL.createObjectURL(new Blob([chunk(img.bufferView)],{type:img.mimeType}));
    try {
        const map=await new THREE.TextureLoader().loadAsync(url);
        map.flipY=false;
        map.anisotropy=4;
        return {geo,map};
    } finally { URL.revokeObjectURL(url); }
}

// Weights use the original model's rest coordinates, centered on the spine.
// Blend each joint into its parent to avoid gaps at the shoulders and neck.
function weightCat(geo) {
    const p=geo.attributes.position;
    const ids=new Uint8Array(p.count*4), weights=new Float32Array(p.count*4);
    const rest=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
        const x=p.getX(i)+.127,y=p.getY(i),z=p.getZ(i),ax=Math.abs(x);
        rest.set([x,y,z],i*3);
        p.setXYZ(i,...point(x,y,z));
        const split=smooth(z,.11,.31);
        const head=smooth(y+.35*(z-.27),-.045,.16)*split;
        const ear=head*smooth(y,.498,.65)*smooth(ax,.17,.28);
        const lid=head*smooth(z,.691,.752)*(1-smooth(Math.hypot(ax-.164,y-.315),.079,.152));
        const tail=(1-smooth(z,-.57,-.412))*smooth(y,-.36,-.23);
        const tip=tail*smooth(y,-.14,.27);
        const leg=(1-smooth(y,-.51,-.205))*smooth(Math.abs(z-.01),.065,.236)*(1-tail);
        const side=x>0?1:0;
        if(head>0){
            ids.set([0,1,2+side,4],4*i);
            weights.set([1-head,head-ear-lid,ear,lid],4*i);
        } else {
            ids.set([0,5+(z>0?0:2)+side,9,10],4*i);
            weights.set([1-leg-tail,leg,tail-tip,tip],4*i);
        }
    }
    geo.setAttribute('restCat',new THREE.BufferAttribute(rest,3));
    geo.setAttribute('skinIndex',new THREE.BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius+=.6;
}

export function fitCat(cat,asset,cfg,palette,design,fabric){
    const frame=new THREE.Group();
    frame.name='Cartoon Orange Cat';
    const bones=[];
    function joint(parent,name,xyz){
        const bone=new THREE.Bone();
        bone.name=name;
        bone.position.fromArray(xyz);
        bones.push(bone);
        parent.add(bone);
        return bone;
    }
    const spine=joint(frame,'Spine',[0,0,0]);
    const head=cat.headGroup=joint(spine,'Head',point(0,.318,.501));
    cat.ears=[-1,1].map(s=>{
        const ear=joint(head,'Ear'+s,[s*.55,.40,0]);
        ear.userData.restZ=0;
        return ear;
    });
    cat.eyeGroup=joint(head,'Blink',[0,0,0]);
    cat.alertEyes=null;
    cat.paws=[];
    for(const front of [true,false])for(const side of [-1,1]){
        const hip=joint(spine,(front?'Front':'Back')+side,point(side*.134,-.299,front?.316:-.30));
        const foot=new THREE.Object3D();
        foot.position.set(0,-.75,front?.17:-.03);
        hip.add(foot);
        hip.footAnchor=foot;
        cat.paws.push(hip);
    }
    cat.tailGroup=joint(spine,'Tail',point(.08,-.16,-.448));
    cat.tailTip=joint(cat.tailGroup,'Tail tip',[.62,.15,-.73]);
    const [base,bib,a,b]=palette;
    const eyes=cat.useCustomColors?[cat.customEyeLeft,cat.customEyeRight]:[cfg.eyeLeft,cfg.eyeRight];
    const pattern=cfg.calicoPattern?1:cfg.siameseMask?2:cfg.tigerStripes?3:cfg.nebulaGalaxyLion?4:0;
    const color=n=>({value:new THREE.Color(n)});
    const mat=new Coat({map:asset.map,roughness:.91,skinning:true});
    mat.palette={
        baseCoat:color(base), bibCoat:color(bib), patchA:color(a??base),patchB:color(b??bib),
        leftIris:color(eyes[0]),rightIris:color(eyes[1]), marking:{value:pattern},
        earPink:color(cfg.earInner), tabby:{value:cfg.gingerTabby||cfg.tigerStripes?1:.26},
        jacket:{value:design.id==='none'?asset.map:fabric(design)}, dressed:{value:design.id==='none'?0:1}
    };
    const model=cat.bodyMesh=new THREE.SkinnedMesh(asset.geo,mat);
    model.name='Cartoon Orange Cat • '+cfg.shortName;
    model.castShadow=true;
    frame.add(model);
    frame.updateMatrixWorld(true);
    model.bind(new THREE.Skeleton(bones));
    // Proportions are cosmetic. Physics and the root used by networking stay untouched.
    frame.scale.set(cfg.sleekBuild ? .88 : cfg.stockyBuild||cfg.cloudUltraFluff ? 1.10 : 1,
        cfg.gingerTabby ? .85 : cfg.foldedEars ? .92 : 1, cfg.sleekBuild ? 1.05 : cfg.shortLegs ? .93 : 1);
    for(const ear of cat.ears){
        if(cfg.foldedEars) ear.rotation.x=1.21;
        if(cfg.smallRoundedEars||cfg.smallEars) ear.scale.y=.74;
        if(cfg.lynxTips) ear.scale.y=1.17;
    }
    cat.visualGroup.add(frame);
    return frame;
}

// Coat variation is evaluated on the rest pose, so the pattern stays fixed
// to the skin as the cat moves. Keep the original fine shading and highlights.
class Coat extends THREE.MeshStandardMaterial {
    copy(source){super.copy(source);this.palette=source.palette;return this;}
    onBeforeCompile(shader){
        Object.assign(shader.uniforms,this.palette);
        shader.vertexShader='attribute vec3 restCat; varying vec3 vCat;\n'+shader.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\nvCat=restCat;');
        shader.fragmentShader=coatHeader+shader.fragmentShader
            .replace('#include <map_fragment>',coatPaint)
            .replace('#include <tonemapping_fragment>',`
                vec3 lightRatio = outgoingLight / max(diffuseColor.rgb,vec3(.04));
                float brightness = dot(lightRatio,vec3(.3,.55,.15));
                float rim = pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
                gl_FragColor.rgb = diffuseColor.rgb * mix(vec3(.59,.58,.67),vec3(1.045,1.03,1.03),
                    smoothstep(.36,1.9,brightness)) + rim * vec3(.105,.094,.115) + totalEmissiveRadiance;
                #include <tonemapping_fragment>
            `);
    }
}
const coatHeader=`
varying vec3 vCat;
uniform vec3 baseCoat,bibCoat,patchA,patchB,earPink,leftIris,rightIris;
uniform float marking,tabby,dressed;
uniform sampler2D jacket;
float spot(vec3 p, vec3 center, vec3 radii){
    return 1.-smoothstep(.94,1.02,length((p-center)/radii));
}
`;
const coatPaint=`
    vec3 src=texture2D(map,vUv).rgb;
    float x=vCat.x, y=vCat.y, z=vCat.z;
    float ax=abs(x);
    float pale=1.-smoothstep(.16,.39,src.r-src.b);
    float stripe=1.-smoothstep(.54,.671,src.g);
    float headZone=smoothstep(.06,.20,y+.35*(z-.27))*smoothstep(.1,.3,z);
    vec3 coat=mix(baseCoat,patchA,stripe*tabby*.66);
    if(marking==1.){
        vec3 q=vCat+.014*sin(24.*vCat.yzx);
        float amber=max(spot(q,vec3(-.31,.53,.54),vec3(.32,.32,.33)),
                        spot(q,vec3(.23,-.08,.15),vec3(.34,.24,.25)));
        amber=max(amber,spot(q,vec3(-.26,-.28,-.33),vec3(.34,.22,.22)));
        float ink=max(spot(q,vec3(.29,.57,.49),vec3(.23,.33,.38)),
                      spot(q,vec3(-.22,-.08,.12),vec3(.29,.28,.23)));
        ink=max(ink,spot(q,vec3(.27,-.19,-.34),vec3(.24,.25,.28)));
        coat=mix(mix(baseCoat,patchA,amber),patchB,ink);
        if(z<-.48)coat=mix(patchA,patchB,smoothstep(-.04,.04,sin(19.*y)));
    } else if(marking==2.){
        float mask=spot(vCat,vec3(0.,.265,.858),vec3(.355,.30,.255));
        float points=max(1.-smoothstep(-.59,-.435,y),1.-smoothstep(-.67,-.46,z));
        points=max(points,headZone*smoothstep(.49,.63,y)*smoothstep(.12,.24,ax));
        coat=mix(coat,patchA,max(points,mask));
        pale*=1.-max(points,mask)*.93;
    } else if(marking==3.){
        float bars=abs(sin(20.*z+2.8*y+sin(y*12.)*.42));
        float flank=(1.-smoothstep(.16,.32,bars))*smoothstep(-.38,-.16,y)*(1.-headZone);
        if(z<-.57) flank=1.-smoothstep(.36,.53,abs(sin(y*19.)));
        coat=mix(coat,patchA,max(flank,stripe*.79));
    } else if(marking==4.){
        float violet=.18+.25*sin(z*12.+6.*y)+.19*smoothstep(.18,.34,ax);
        coat=mix(coat,patchB,clamp(violet,0.,.7));
    }
    vec3 fur=mix(coat,bibCoat,pale)*clamp(src.r/mix(.872,.975,pale),.70,1.11);
    // Preserve the nose, mouth, ear interiors and star-shaped catchlights.
    if(y>.45 && z>.24 && src.b>src.g-.085 && src.r>src.g+.09) fur=earPink*src.r;
    if(ax<.14 && z>.83 && y<.28 && src.g<.69) fur=src;
    if(z>.673 && length(vec2(ax-.163,y-.316))<.102){
        vec3 iris=x<0.?leftIris:rightIris;
        float irisMask=smoothstep(.125,.25,src.r);
        vec3 eye=mix(src,iris*(.48+src.r*.81),irisMask);
        float contour=1.-smoothstep(.54,.79,src.r);
        fur=mix(fur,eye,contour);
        if(src.g>.795)fur=src;
    }
    if(dressed>.5 && z>-.426 && z<.54 && y>-.358 && y<.15 && headZone<.2){
        float u=atan(x,z+.018)/6.2831853+.5;
        float v=clamp((.122-y)*1.34,0.,.638);
        fur=texture2D(jacket,vec2(u,1.-v)).rgb;
    }
    diffuseColor.rgb=fur;
`;

// Explore peers keep the smaller scale used by the festival's mounts and hats.
// Their lightweight rig follows interpolated positions without simulating input.
export function exploreCat(asset,cfg,skin){
    const root=new THREE.Group(), pose=new THREE.Group();
    const cat={visualGroup:new THREE.Group()};
    pose.userData.peerBody=true;
    root.add(pose);
    pose.add(cat.visualGroup);
    const colors=skin?.colors||[cfg.bodyColor,cfg.bellyColor,cfg.patchColor1,cfg.patchColor2];
    fitCat(cat,asset,cfg,colors,{id:'none'});
    cat.visualGroup.scale.setScalar(.64*cfg.visualScale);
    const previous=new THREE.Vector3();
    let stride=0, pace=0;
    root.userData.animatePet=(t,dt)=>{
        const distance=previous.distanceTo(root.position);
        previous.copy(root.position);
        const step=distance<2?distance:0;
        stride+=step*2.8;
        pace+=(Math.min(1,step/Math.max(.001,dt*3))-pace)*Math.min(1,dt*14);
        const swing=pace*Math.sin(stride);
        cat.paws.forEach((hip,i)=>hip.rotation.x=(i===1||i===2?-.43:.43)*swing);
        cat.visualGroup.position.y=.064*Math.abs(swing);
        cat.headGroup.rotation.z=.033*Math.sin(1.5*t);
        cat.eyeGroup.scale.y=Math.min(1,.06+19*Math.abs(Math.sin(.88*t)));
        cat.tailGroup.rotation.y=.27*Math.sin(t*2.3);
        cat.tailTip.rotation.z=.28*Math.sin(t*2.3-.5);
    };
    return root;
}
