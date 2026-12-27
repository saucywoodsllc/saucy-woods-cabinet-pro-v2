
/* =========================================
   SAUCY WOODS CABINET PRO 2.0
   ALPHA 10 - CUSTOM ENGINEERING
   PHASE 3 - COMPARTMENT CUT LISTS
   ========================================= */

const SWCustomEngineering = (() => {

  function calculate(c,s){

    const parts = [];
    const warnings = [];
    const EPS = 0.000001;

    function add(name,qty,length,width,
      thickness,material){

      if(!qty) return;

      if(
        [length,width,thickness].some(
          v=>!Number.isFinite(v)||v<=0
        )
      ){

        warnings.push(
          'Invalid dimensions: '+name
        );

        return;

      }

      parts.push({
        cabinet:c.label,
        name,
        qty,
        length,
        width,
        thickness,
        material
      });

    }

    const W = Number(c.width);
    const OH = Number(c.height);
    const OD = Number(c.depth);

    const T = Number(
      c.plywoodThickness ?? s.plywoodThickness
    );

    const B = Number(
      c.backThickness ?? s.backThickness
    );

    const R = Number(
      c.backRecess ?? s.backRecess
    );

    const BD = Number(
      c.backDado ?? s.backDado
    );

    const A = Number(
      c.bottomDado ?? s.bottomDado
    );

    const F = Number(
      c.faceFrameWidth ?? s.faceFrameWidth
    );

    const FT = Number(
      c.faceFrameThickness ??
      s.faceFrameThickness
    );

    const face =
      (c.construction || s.construction)
      !== 'frameless';

    const toe = Number(
      c.toeKickHeight ?? s.toeKickHeight
    );

    const gap = Number(
      c.doorGap ?? s.doorGap
    );

    const overlay = face
      ? Number(c.overlay ?? s.overlay)
      : T-gap/2;

    const H = OH-toe;
    const D = OD-(face?FT:0);
    const IW = W-2*T;
    const ID = D-R-B;

    const compartments = c.compartments;

    if(
      [W,H,D,IW,ID,T,B].some(
        v=>!Number.isFinite(v)||v<=0
      ) ||
      !Array.isArray(compartments) ||
      !compartments.length ||
      !Number.isFinite(toe) ||
      toe<0 ||
      !Number.isFinite(gap) ||
      gap<0 ||
      !Number.isFinite(overlay) ||
      overlay<0 ||
      !Number.isFinite(A) ||
      !Number.isFinite(BD) ||
      A<0 || A>=T ||
      BD<0 || BD>=T ||
      !Number.isFinite(R) ||
      R<0 ||
      (face && (
        !Number.isFinite(F) ||
        !Number.isFinite(FT) ||
        F<=0 || FT<=0 ||
        W<=2*F || H<=2*F
      ))
    ){

      warnings.push(
        'Invalid custom cabinet geometry.'
      );

      return {parts,warnings};

    }

    const cells = compartments.map(p=>({

      ...p,

      x:Number(p.x),
      y:Number(p.y),
      w:Number(p.w),
      h:Number(p.h)

    }));

    let area = 0;

    for(let i=0;i<cells.length;i++){

      const p = cells[i];

      if(
        [p.x,p.y,p.w,p.h].some(
          v=>!Number.isFinite(v)
        ) ||
        p.x < -EPS ||
        p.y < -EPS ||
        p.w<=0 ||
        p.h<=0 ||
        p.x+p.w>1+EPS ||
        p.y+p.h>1+EPS ||
        ![
          'empty','open','door',
          'double','drawer','glass'
        ].includes(p.type)
      ){

        warnings.push(
          'Invalid compartment layout.'
        );

        return {parts,warnings};

      }

      area += p.w*p.h;

      for(let j=0;j<i;j++){

        const q = cells[j];

        const overlapW = Math.min(
          p.x+p.w,q.x+q.w
        )-Math.max(p.x,q.x);

        const overlapH = Math.min(
          p.y+p.h,q.y+q.h
        )-Math.max(p.y,q.y);

        if(overlapW>EPS && overlapH>EPS){

          warnings.push(
            'Overlapping compartments.'
          );

          return {parts,warnings};

        }

      }

    }

    if(Math.abs(area-1)>EPS){

      warnings.push(
        'Compartments do not cover cabinet body.'
      );

      return {parts,warnings};

    }

    /* CABINET CARCASS */

    add(
      'Cabinet side',2,
      H,D,T,'Cabinet plywood'
    );

    add(
      'Bottom - dadoed',1,
      IW+2*A,ID,T,'Cabinet plywood'
    );

    const solidTop =
      c.customType==='tall' ||
      c.customType==='upper' ||
      c.topConstruction==='solid' ||
      toe===0;

    if(solidTop){

      add(
        'Cabinet top',1,
        IW,ID,T,'Cabinet plywood'
      );

    }else{

      add(
        'Top stretcher',2,
        IW,4,T,'Cabinet plywood'
      );

    }

    add(
      'Recessed back',1,
      H,IW+2*BD,B,'Back plywood'
    );

    /* TOE KICK PLATFORM */

    if(toe>0){

      const TD = D-Number(
        c.toeKickSetback ??
        s.toeKickSetback
      );

      add(
        'Toe kick front and rear',2,
        W,toe,T,'Cabinet plywood'
      );

      add(
        'Toe kick ends',2,
        TD-2*T,toe,T,'Cabinet plywood'
      );

    }

    /* OUTER FACE FRAME */

    if(face){

      add(
        'Face frame stile',2,
        H,F,FT,'Hardwood'
      );

      add(
        'Face frame rail',2,
        W-2*F,F,FT,'Hardwood'
      );

    }

    /* SHARED COMPARTMENT BOUNDARIES */

    const edges = [];

    function near(a,b){

      return Math.abs(a-b)<EPS;

    }

    function edge(direction,pos,start,end){

      if(end-start<EPS) return;

      edges.push({
        direction,pos,start,end
      });

    }

    for(let i=0;i<cells.length;i++){

      const p = cells[i];

      for(let j=i+1;j<cells.length;j++){

        const q = cells[j];

        if(
          near(p.x+p.w,q.x) ||
          near(q.x+q.w,p.x)
        ){

          edge(
            'vertical',
            near(p.x+p.w,q.x)
              ? q.x : p.x,
            Math.max(p.y,q.y),
            Math.min(
              p.y+p.h,q.y+q.h
            )
          );

        }

        if(
          near(p.y+p.h,q.y) ||
          near(q.y+q.h,p.y)
        ){

          edge(
            'horizontal',
            near(p.y+p.h,q.y)
              ? q.y : p.y,
            Math.max(p.x,q.x),
            Math.min(
              p.x+p.w,q.x+q.w
            )
          );

        }

      }

    }

    edges.sort((a,b)=>

      a.direction.localeCompare(
        b.direction
      ) ||
      a.pos-b.pos ||
      a.start-b.start

    );

    const merged = [];

    edges.forEach(e=>{

      const last =
        merged[merged.length-1];

      if(
        last &&
        last.direction===e.direction &&
        near(last.pos,e.pos) &&
        e.start<=last.end+EPS
      ){

        last.end = Math.max(
          last.end,e.end
        );

      }else{

        merged.push({...e});

      }

    });

    /* INTERMEDIATE STRUCTURE */

    merged.forEach(e=>{

      const horizontal =
        e.direction==='horizontal';

      const span = horizontal ? W : H;

      const startDeduction =
        near(e.start,0) ? T : T/2;

      const endDeduction =
        near(e.end,1) ? T : T/2;

      const length =
        (e.end-e.start)*span -
        startDeduction-endDeduction;

      add(
        horizontal
          ? 'Horizontal partition'
          : 'Vertical divider',
        1,length,ID,T,
        'Cabinet plywood'
      );

      if(face){

        const frameLength =
          (e.end-e.start)*span -
          (near(e.start,0)?F:F/2) -
          (near(e.end,1)?F:F/2);

        add(
          horizontal
            ? 'Intermediate face frame rail'
            : 'Intermediate face frame stile',
          1,frameLength,F,FT,
          'Hardwood'
        );

      }

    });

    if(
      merged.some(e=>
        e.direction==='horizontal'
      ) &&
      merged.some(e=>
        e.direction==='vertical'
      )
    ){

      warnings.push(
        'Mixed divider intersections require '+
        'manual joinery and partition review.'
      );

    }

    /* FIVE PIECE DOORS */

    const style =
      c.doorStyle || s.doorStyle || 'shaker';

    function makeDoor(w,h,qty,label){

      if(w<=0 || h<=0){

        warnings.push(
          label+': Invalid door size.'
        );

        return;

      }

      if(style==='slab'){

        add(
          label+' slab door',
          qty,h,w,0.75,'Door panel'
        );

        return;

      }

      if(style==='raised'){

        warnings.push(
          label+
          ': Raised panel tooling requires review.'
        );

        return;

      }

      const stile = style==='slim'
        ? 1.5 : Number(s.doorStileWidth);

      const rail = style==='slim'
        ? 1.5 : Number(s.doorRailWidth);

      const tenon = Number(s.doorTenon);
      const groove = Number(s.panelGroove);
      const clearance = Number(s.panelClearance);

      if(w<=2*stile || h<=2*rail){

        warnings.push(
          label+': Door too small for frame.'
        );

        return;

      }

      add(
        label+' door stile',
        qty*2,h,stile,0.75,'Hardwood'
      );

      add(
        label+' door rail',
        qty*2,
        w-2*stile+2*tenon,
        rail,0.75,'Hardwood'
      );

      add(
        label+' door center panel',
        qty,
        h-2*rail+2*groove-clearance,
        w-2*stile+2*groove-clearance,
        0.25,'Door panel'
      );

      if(h>60 || w>24){

        warnings.push(
          label+
          ': Large door. Verify stability, '+
          'hinge count and hardware limits.'
        );

      }

    }

    /* INDIVIDUAL DRAWER BOXES */

    function makeDrawer(
      openingW,openingH,frontW,frontH,label
    ){

      add(
        label+' drawer front - slab allowance',
        1,frontW,frontH,0.75,'Hardwood'
      );

      const DT = Number(s.drawerThickness);
      const rabbet = Number(s.drawerRabbet);
      const dado = Number(s.drawerDado);

      const outsideW =
        openingW-1.625+2*DT;

      const slide = [
        9,12,15,18,21
      ].filter(
        n=>n<=ID-0.5
      ).pop();

      const boxH = Math.min(
        openingH-1,
        frontH-1.5
      );

      if(
        !slide ||
        !Number.isFinite(DT) ||
        DT<=0 ||
        outsideW<=2*DT ||
        boxH<=0 ||
        !Number.isFinite(rabbet) ||
        !Number.isFinite(dado) ||
        rabbet<=0 ||
        rabbet>=DT ||
        dado<=0 ||
        dado>=DT
      ){

        warnings.push(
          label+
          ': Drawer box requires manual review.'
        );

        return;

      }

      const crossLength =
        outsideW-2*DT+2*rabbet;

      const bottomW =
        outsideW-2*DT+2*dado;

      const bottomD =
        slide-2*DT+2*dado;

      add(
        label+' drawer side',
        2,slide,boxH,DT,'Drawer plywood'
      );

      add(
        label+' drawer front and back',
        2,crossLength,boxH,DT,
        'Drawer plywood'
      );

      add(
        label+' drawer bottom',
        1,bottomD,bottomW,
        0.25,'Back plywood'
      );

      warnings.push(
        label+': Verify '+slide+
        ' inch undermount slide, box width, '+
        'load rating and rear machining.'
      );

      if(outsideW>36){

        warnings.push(
          label+
          ': Wide drawer. Verify bottom '+
          'reinforcement and slide capacity.'
        );

      }

    }

    /* COMPARTMENT ENGINEERING */

    cells.forEach((p,index)=>{

      const label =
        'Opening '+(index+1);

      const nominalW = p.w*W;
      const nominalH = p.h*H;

      const member = face ? F : T;

      const left =
        near(p.x,0) ? member : member/2;

      const right =
        near(p.x+p.w,1)
          ? member : member/2;

      const top =
        near(p.y,0) ? member : member/2;

      const bottom =
        near(p.y+p.h,1)
          ? member : member/2;

      const openingW =
        nominalW-left-right;

      const openingH =
        nominalH-top-bottom;

      if(openingW<=0 || openingH<=0){

        warnings.push(
          label+': Opening is too small.'
        );

        return;

      }

      const internalOverlay = Math.min(
        overlay,
        Math.max(0,(member-gap)/2)
      );

      const frontW = openingW +
        (near(p.x,0)
          ? overlay : internalOverlay) +
        (near(p.x+p.w,1)
          ? overlay : internalOverlay);

      const frontH = openingH +
        (near(p.y,0)
          ? overlay : internalOverlay) +
        (near(p.y+p.h,1)
          ? overlay : internalOverlay);

      if(
        internalOverlay<overlay-EPS &&
        merged.length
      ){

        warnings.push(
          label+
          ': Interior overlay reduced to '+
          'maintain the specified front gap.'
        );

      }

      if(p.type==='door'){

        makeDoor(
          frontW,frontH,1,label
        );

      }

      if(p.type==='double'){

        makeDoor(
          (frontW-gap)/2,
          frontH,2,label
        );

      }

      if(p.type==='glass'){

        warnings.push(
          label+
          ': Glass door requires manual '+
          'frame and glass engineering.'
        );

      }

      if(p.type==='drawer'){

        makeDrawer(
          openingW,openingH,
          frontW,frontH,label
        );

      }

      if(p.type!=='drawer'){

        const shelfCount = Math.max(
          0,Math.min(
            20,Math.floor(Number(p.shelves)||0)
          )
        );

        const shelfW =
          nominalW -
          (near(p.x,0)?T:T/2) -
          (near(p.x+p.w,1)?T:T/2) -
          Number(s.shelfClearance);

        add(
          label+' adjustable shelf',
          shelfCount,
          shelfW,
          ID-Number(s.shelfSetback),
          T,'Cabinet plywood'
        );

      }

    });

    warnings.push(
      'Custom cut list is preliminary. '+
      'Partitions are estimated as butt joints. '+
      'Verify actual joinery, face frame '+
      'intersections, overlays and hardware.'
    );

    warnings.push(
      'Interior accessories, concealed '+
      'pullouts and coat rods are not '+
      'included in this version.'
    );

    return {
      parts,
      warnings:[...new Set(warnings)]
    };

  }

  return {calculate};

})();

/* CONNECT TO ORIGINAL ENGINEERING ENGINE */

const SWOriginalEngineeringCalculate =
  SWEngineering.calculate;

SWEngineering.calculate = function(c,s){

  if(
    c.isCustom &&
    Array.isArray(c.compartments)
  ){

    return SWCustomEngineering.calculate(
      c,s
    );

  }

  return SWOriginalEngineeringCalculate(
    c,s
  );

};

SWEngineering.calculateProject =
  function(project){

    const s =
      SWEngineering.settings(project);

    const parts = [];
    const warnings = [];

    project.cabinets.forEach(c=>{

      const result =
        SWEngineering.calculate(c,s);

      parts.push(...result.parts);

      result.warnings.forEach(w=>{

        warnings.push(
          c.label+': '+w
        );

      });

    });

    return {parts,warnings};

  };

/* END ALPHA 10 - CUSTOM ENGINEERING */
/* ALPHA 11.2 - INTERIOR ENGINEERING */

(() => {

  const previousCalculate =
    SWCustomEngineering.calculate;

  SWCustomEngineering.calculate =
    function(c,s){

    const result =
      previousCalculate(c,s);

    const parts = result.parts;
    const warnings = result.warnings;

    if(!parts.length) return result;

    function add(name,qty,length,width,
      thickness,material){

      if(
        qty<=0 ||
        [length,width,thickness].some(
          v=>!Number.isFinite(v)||v<=0
        )
      ){

        warnings.push(
          'Invalid interior component: '+name
        );

        return;

      }

      parts.push({
        cabinet:c.label,
        name,
        qty,
        length,
        width,
        thickness,
        material
      });

    }

    const W = Number(c.width);

    const H = Number(c.height) -
      Number(c.toeKickHeight ??
        s.toeKickHeight);

    const T = Number(
      c.plywoodThickness ??
      s.plywoodThickness
    );

    const F = Number(
      c.faceFrameWidth ??
      s.faceFrameWidth
    );

    const FT = Number(
      c.faceFrameThickness ??
      s.faceFrameThickness
    );

    const face =
      (c.construction || s.construction)
      !== 'frameless';

    const ID = Number(c.depth) -
      (face?FT:0) -
      Number(c.backRecess ??
        s.backRecess) -
      Number(c.backThickness ??
        s.backThickness);

    const DT = Number(s.drawerThickness);
    const rabbet = Number(s.drawerRabbet);
    const dado = Number(s.drawerDado);

    const member = face?F:T;
    const EPS = 0.000001;

    const near = (a,b)=>
      Math.abs(a-b)<EPS;

    const oldWarning =
      'Interior accessories, concealed '+
      'pullouts and coat rods are not '+
      'included in this version.';

    const warningIndex =
      warnings.indexOf(oldWarning);

    if(warningIndex>=0){

      warnings.splice(warningIndex,1);

    }

    c.compartments.forEach((p,index)=>{

      const interior = p.interior;

      if(!interior) return;

      const label =
        'Opening '+(index+1);

      const nominalW = p.w*W;
      const nominalH = p.h*H;

      const openingW = nominalW -
        (near(p.x,0)?member:member/2) -
        (near(p.x+p.w,1)?member:member/2);

      const openingH = nominalH -
        (near(p.y,0)?member:member/2) -
        (near(p.y+p.h,1)?member:member/2);

      const insideW = nominalW -
        (near(p.x,0)?T:T/2) -
        (near(p.x+p.w,1)?T:T/2);

      if(
        openingW<=0 ||
        openingH<=0 ||
        insideW<=0
      ){

        warnings.push(
          label+': Invalid interior opening.'
        );

        return;

      }

      if(p.type==='drawer'){

        if(interior.coatRod ||
          Number(interior.pullouts)>0){

          warnings.push(
            label+
            ': Interior accessories conflict '+
            'with exterior drawer.'
          );

        }

        return;

      }

      /* CONCEALED PULLOUT DRAWERS */

      const count = Math.max(
        0,Math.min(
          20,
          Math.floor(
            Number(interior.pullouts)||0
          )
        )
      );

      const boxH =
        Number(interior.pulloutHeight)||6;

      const pulloutZone =
        count>0
          ? boxH+(count-1)*boxH*1.5
          : 0;

      if(count>0){

        const slide = [
          9,12,15,18,21
        ].filter(
          n=>n<=ID-1
        ).pop();

        const outsideW =
          openingW-1.625+2*DT;

        if(
          !slide ||
          !Number.isFinite(DT) ||
          DT<=0 ||
          outsideW<=2*DT ||
          boxH<=0 ||
          pulloutZone>openingH ||
          !Number.isFinite(rabbet) ||
          rabbet<=0 ||
          rabbet>=DT ||
          !Number.isFinite(dado) ||
          dado<=0 ||
          dado>=DT
        ){

          warnings.push(
            label+
            ': Concealed pullouts require '+
            'manual dimension review.'
          );

        }else{

          const crossLength =
            outsideW-2*DT+2*rabbet;

          const bottomW =
            outsideW-2*DT+2*dado;

          const bottomD =
            slide-2*DT+2*dado;

          add(
            label+' concealed pullout side',
            count*2,
            slide,boxH,DT,
            'Drawer plywood'
          );

          add(
            label+
            ' concealed pullout front/back',
            count*2,
            crossLength,boxH,DT,
            'Drawer plywood'
          );

          add(
            label+' concealed pullout bottom',
            count,
            bottomD,bottomW,
            0.25,'Back plywood'
          );

          warnings.push(
            label+': Hardware required: '+
            count+' pairs of '+slide+
            ' inch undermount slides and '+
            count+' pairs of locking devices.'
          );

          warnings.push(
            label+
            ': Verify hinge clearance, '+
            'slide mounting spacers, '+
            'drawer width and rear machining.'
          );

          if(outsideW>36){

            warnings.push(
              label+
              ': Wide concealed pullout. '+
              'Verify slide capacity and '+
              'bottom reinforcement.'
            );

          }

        }

      }

      /* COAT ROD */

      if(interior.coatRod){

        const rodOffset =
          Number(interior.rodOffset)||4;

        const rodLength = insideW;

        warnings.push(
          label+
          ': Coat rod nominal span: '+
          formatMeasurement(rodLength)+
          '. One rod and two end supports. '+
          'Deduct mounting hardware allowance.'
        );

        if(rodLength>36){

          warnings.push(
            label+
            ': Long coat rod. Verify '+
            'center support requirements.'
          );

        }

        if(
          rodOffset<=0 ||
          rodOffset>=openingH
        ){

          warnings.push(
            label+
            ': Coat rod position is invalid.'
          );

        }

        if(ID<20){

          warnings.push(
            label+
            ': Verify hanger depth clearance.'
          );

        }

        if(
          count>0 &&
          rodOffset+pulloutZone>=openingH
        ){

          warnings.push(
            label+
            ': Coat rod and pullouts may conflict.'
          );

        }

        if(count>0){

          const hangingClearance =
            openingH-rodOffset-pulloutZone;

          if(hangingClearance>0){

            warnings.push(
              label+
              ': Estimated hanging clearance: '+
              formatMeasurement(
                hangingClearance
              )
            );

          }

        }

      }

      if(
        Number(p.shelves)>0 &&
        (interior.coatRod || count>0)
      ){

        warnings.push(
          label+
          ': Verify adjustable shelf clearance '+
          'with interior accessories.'
        );

      }

    });

    warnings.push(
      'Interior engineering is preliminary. '+
      'Verify hardware specifications and '+
      'actual mounting clearances before cutting.'
    );

    return {
      parts,
      warnings:[...new Set(warnings)]
    };

  };

})();

/* END ALPHA 11.2 */
