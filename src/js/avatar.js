'use strict';

class Avatar {
  // Appearance configuration, allowed select values and palettes.
    static palettes = {
        skin:{light:'#F1C49B',medium:'#C98B61',dark:'#75452F'},
        hair:{black:'#211C1B',brown:'#493020',blonde:'#E8C75B',red:'#A64225',gray:'#8d939f',white:'#F2F1EB',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',beige:'#C8AE86'},
        eyes:{blue:'#2877C7',green:'#398D48',brown:'#704322',gray:'#828b98'},
        clothes:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        bottomColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        shoeColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        hatColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        sockColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        coatColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        scarfColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'},
        bagColor:{red:'#C43C35',blue:'#2877C7',green:'#27834A',yellow:'#E5C13C',orange:'#E78B2F',purple:'#8452A5',pink:'#E77BA1',brown:'#8A5B3D',black:'#34343B',white:'#F2F1EB',gray:'#8A909A',beige:'#C8AE86'}
    };
    static sections = [
        ['Basic appearance',[
        ['age','Age',['child','teenager','adult','senior']],
        ['height','Height',['short','average','tall']],
        ['bodyType','Body type',['slim','average','chubby','strong']],
        ['skin','Skin tone',['light','medium','dark']],
        ['eyes','Eye color',['blue','green','brown','gray','black']],
        ['eyeSize','Eye size',['small','medium','big']],
        ['hair','Hair color',['black','brown','blonde','red','gray','white','blue','green','yellow','orange','purple','pink','beige']],
        ['hairstyle','Hairstyle',['short','side_part','spiky','curly','long','bob','ponytail','afro','mohawk','bald']]
        ]],
        ['Clothing',[
        ['clothing','Top / dress',['tanktop','tshirt','sweater','hoodie','shirt','jacket','dress']],
        ['clothes','Top color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['pattern','Top pattern',['plain','striped','checked','spotted']],
        ['sleeves','Sleeves',['short','long']],
        ['outerwear','Coat',['none','short','long']],
        ['coatColor','Coat color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['bottom','Bottom',['jeans','trousers','shorts','skirt']],
        ['bottomLength','Skirt length',['short','long']],
        ['bottomColor','Bottom color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['socks','Socks',['none','yes']],
        ['sockColor','Sock color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['shoes','Shoes',['sneakers','boots','flats']],
        ['shoeColor','Shoe color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']]
        ]],
        ['Accessories',[
        ['glasses','Glasses',['none','round','square','sunglasses']],
        ['hat','Hat',['none','beanie','cap','winter']],
        ['hatColor','Hat color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['scarf','Scarf',['none','yes']],
        ['scarfColor','Scarf color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['watch','Watch',['none','yes']],
        ['belt','Belt',['none','yes']],
        ['bag','Bag',['none','yes']],
        ['bagColor','Bag color',['red','blue','green','yellow','orange','purple','pink','brown','black','white','gray','beige']],
        ['necklace','Necklace',['none','beads']],
        ['ring','Ring',['none','yes']],
        ['earrings','Earrings',['none','studs','single_hoop']]
        ]],
        ['Face details',[
        ['facialHair','Facial hair',['none','mustache','beard','goatee']],
        ['freckles','Freckles',['none','yes']],
        ['tattoo','Forehead tattoo',['none','yes']]
        ]]
    ];
    static defaults = {
        age:'adult',height:'average',bodyType:'average',skin:'light',eyes:'blue',eyeSize:'medium',hair:'brown',hairstyle:'short',
        clothing:'tshirt',clothes:'green',pattern:'plain',sleeves:'short',outerwear:'none',coatColor:'beige',
        bottom:'jeans',bottomLength:'short',bottomColor:'blue',socks:'none',sockColor:'white',
        shoes:'sneakers',shoeColor:'white',glasses:'none',hat:'none',hatColor:'red',scarf:'none',scarfColor:'red',
        watch:'none',belt:'none',bag:'none',bagColor:'brown',necklace:'none',ring:'none',earrings:'none',facialHair:'none',freckles:'none',tattoo:'none'
    };
    constructor({root} = {}) {
        this.root = typeof root === 'string' ? document.querySelector(root) : root;
        if (!this.root) throw new Error('Avatar requires a root element');
        this.mode = 'user';
        this.svg = this.root.querySelector('svg');
        this.createAppearanceInfo();
        this.controls = this.root.querySelector('.avatar-controls');
        if (!this.svg || !this.controls) throw new Error('Avatar requires SVG and controls elements');
        this.namespaceSvgIds();
        this.appearance = {...Avatar.defaults};
        this.buildControls();
        this.prepareLayers();
        this.bindButton(this.root.querySelector('[data-action="reset"]'), () => this.reset());
        this.bindButton(this.root.querySelector('[data-action="random"]'), () => this.randomize());
        this.setAppearance();
        
    }

    static nextId = 0;

    // Each SVG receives unique IDs; its original IDs are saved in data-avatar-part.
    // This prevents <clipPath>, <pattern> and <use> collisions across characters.
    namespaceSvgIds() {
        const prefix = `av${++Avatar.nextId}-`;
        const idMap = new Map();
        this.parts = new Map();
        this.svg.querySelectorAll('[id]').forEach(el => {
        const original = el.getAttribute('id');
        idMap.set(original, prefix + original);
        this.parts.set(original, el);
        el.dataset.avatarPart = original;
        el.setAttribute('id', prefix + original);
        });
        // Also register pieces that are identified by data-avatar-part but have no id.
        this.svg.querySelectorAll('[data-avatar-part]').forEach(el => {
        this.parts.set(el.getAttribute('data-avatar-part'), el);
        });
        this.svg.querySelectorAll('*').forEach(el => {
        for (const attr of [...el.attributes]) {
            let value = attr.value;
            value = value.replace(/url\(#([^)]+)\)/g, (all, id) =>
            idMap.has(id) ? `url(#${idMap.get(id)})` : all);
            if ((attr.name === 'href' || attr.name === 'xlink:href') && value.startsWith('#')) {
            const id = value.slice(1);
            if (idMap.has(id)) value = `#${idMap.get(id)}`;
            }
            if (value !== attr.value) el.setAttribute(attr.name, value);
        }
        });
    }

    part(id) {
        return this.parts.get(id) || null;
    }

    bindButton(target, callback) {
        const element = typeof target === 'string' ? document.querySelector(target) : target;
        if (element) element.addEventListener('click', callback);
    }

    static title(value) {
        const pretty = {side_part:'Side part',tshirt:'T-shirt',tanktop:'Tank top',sunglasses:'Sunglasses',winter:'Winter hat',beads:'Beads',studs:'Stud earrings',single_hoop:'Single hoop (right ear)',yes:'Yes',none:'None',facialHair:'Facial hair',senior:'Older adult',chubby:'Chubby',checked:'Checked',spotted:'Spotted',eyeSize:'Eye size'};
        return pretty[value] || value.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
    }

    buildControls() {
        this.controls.replaceChildren();
        for (const [section, fields] of Avatar.sections) {
        const heading = document.createElement('h2');
        heading.textContent = section;
        this.controls.append(heading);
        for (const [key, label, options] of fields) {
            const wrapper = document.createElement('label');
            wrapper.textContent = label;
            const select = document.createElement('select');
            // Control lookup is scoped to this avatar; no global IDs.
            select.dataset.key = key;
            for (const value of options) {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = Avatar.title(value);
            select.append(option);
            }
            select.value = this.appearance[key];
            select.addEventListener('change', () => this.setAppearance({[key]:select.value}));
            wrapper.append(select);
            this.controls.append(wrapper);
        }
        }
    }

    prepareLayers() {
        // SVG hierarchy is defined in avatar_fragment.html.
        // No moving face/scarf/hair nodes: avoiding mdBook-dependent SVG restructuring.
        this.characterLayer = this.part('character');
        this.head = this.part('head-transform');
        // Report missing expected layers rather than silently ignoring controls.
        const required = ['character','head-transform','hair-front','hair-back','hats',
        'scarf','watch','tattoo','facial-hair','necklace','ring','earrings',
        'single-hoop','freckles','outerwear','shoes','body','lower-body'];
        const missing = required.filter(id => !this.part(id));
        if (missing.length) throw new Error(`Avatar: missing SVG parts: ${missing.join(', ')}`);
        if (!this.characterLayer || !this.head) throw new Error('Avatar: invalid SVG hierarchy');
        const hairBack = this.part('hair-back');
        if (hairBack && hairBack.parentNode !== this.head) this.head.prepend(hairBack);
        const facialHair = this.part('facial-hair');
        const hatsLayer = this.part('hats');
        if (facialHair && hatsLayer && facialHair.parentNode === this.head) {
        this.head.insertBefore(facialHair, hatsLayer);
        }
    }

    visible(id, enabled) {
        const el = this.part(id);
        if (!el) return;
        el.toggleAttribute('hidden', !enabled);
        el.style.display = enabled ? '' : 'none';
    }

    showByAttribute(key, value) {
        this.svg.querySelectorAll('[data-' + key + ']').forEach(el => {
        const enabled = el.getAttribute('data-' + key) === value;
        el.toggleAttribute('hidden', !enabled);
        el.style.display = enabled ? '' : 'none';
        });
    }

    color(variable, palette, value) {
        this.svg.style.setProperty('--' + variable, Avatar.palettes[palette][value]);
    }

    getAppearance() {
        return {
            ...this.appearance,
        };
    }

    setAppearance(changes = {}) {
        this.setAppearanceInfo(changes);
        const a = this.appearance;
        for (const [key, value] of Object.entries(changes)) {
            if (!Object.hasOwn(Avatar.defaults, key)) continue;
            const control = this.controls.querySelector('select[data-key="' + key + '"]');
            if (!control || !Array.from(control.options).some(option => option.value === value)) continue;
            a[key] = value;
            control.value = value;
        }
        // Coat logic is preserved from the current version.
        if (a.outerwear !== 'none' && a.clothing !== 'tanktop') {
        a.clothing = 'tanktop';
        this.controls.querySelector('select[data-key="clothing"]').value = 'tanktop';
        }
        for (const key of ['skin','eyes','hair','clothes']) this.color(key,key,a[key]);
        for (const [key,palette] of [['bottom','bottomColor'],['shoes','shoeColor'],['hat','hatColor'],['socks','sockColor'],['coat','coatColor'],['scarf','scarfColor'],['bag','bagColor']]) this.color(key,palette,a[palette]);
        this.svg.style.setProperty('--jacket',a.clothes==='black'?'#656575':'#39445e');
        this.svg.style.setProperty('--arm-color',(a.clothing==='tanktop'||(a.sleeves==='short'&&a.outerwear==='none'&&a.clothing!=='dress'))?'var(--skin)':'var(--clothes)');
        this.showByAttribute('hair',a.hairstyle);
        this.showByAttribute('clothing',a.outerwear==='none'?a.clothing:'__hidden__');
        this.showByAttribute('bottom',a.clothing==='dress'?'skirt':a.bottom);
        this.showByAttribute('shoes',a.shoes);
        this.showByAttribute('glasses',a.glasses);
        this.showByAttribute('hat',a.hat);
        this.showByAttribute('facial',a.facialHair);
        this.showByAttribute('pattern',a.outerwear==='none'?a.pattern:'__hidden__');
        for (const [id,on] of [['tattoo',a.tattoo==='yes'],['freckles',a.freckles==='yes'],['necklace',a.necklace==='beads'],['ring',a.ring==='yes'],['earrings',a.earrings==='studs'],['single-hoop',a.earrings==='single_hoop'],['scarf',a.scarf==='yes'],['watch',a.watch==='yes'],['belt',a.belt==='yes'],['bag',a.bag==='yes'],['socks',a.socks==='yes'],['outerwear',a.outerwear!=='none'],['short-sleeves',a.sleeves==='short'&&a.outerwear==='none'&&!['dress','tanktop'].includes(a.clothing)],['wrinkles',a.age==='senior']]) this.visible(id,on);

        const tails = this.part('coat-tails');
        if (tails) tails.setAttribute('d',a.outerwear==='short'?'M85 387 L80 407 Q150 431 220 407 L215 387Z':'M85 387 L78 481 Q150 505 222 481 L215 387Z');
        const skirt = this.svg.querySelector('[data-bottom="skirt"] > path:nth-child(2)');
        if (skirt) skirt.setAttribute('d',a.bottomLength==='long'?'M111 354 L189 354 L220 532 Q150 548 80 532Z':'M111 354 L189 354 L230 448 Q150 467 70 448Z');

        const heightFactor = {short:0.88,average:1,tall:1.065}[a.height];
        const ageFactor = {child:0.77,teenager:0.9,adult:1,senior:0.97}[a.age];
        this.characterLayer.setAttribute('transform',`translate(150 612) scale(1 ${heightFactor*ageFactor}) translate(-150 -612)`);
        const widthFactor = {slim:0.72,average:1,chubby:1.14,strong:1.5}[a.bodyType];
        const watch = this.part('watch');
        if (watch) watch.setAttribute('transform',`translate(150 0) scale(${widthFactor} 1) translate(-150 0) translate(12 12)`);
        for (const id of ['body','hands','lower-body','shoes','socks','outerwear','short-sleeves','patterns','belt']) {
            const el = this.part(id);
            if (el) el.setAttribute('transform',`translate(150 0) scale(${widthFactor} 1) translate(-150 0)${id==='hands'?' translate(0 12)':''}`);
        }
        const headFactor = {child:1.12,teenager:1.045,adult:1,senior:0.985}[a.age];
        this.head.setAttribute('transform',`translate(150 146) scale(${headFactor}) translate(-150 -146)`);
        const eyeScale = {small:0.82,medium:1,big:1.24}[a.eyeSize];
        for (const [id,x] of [['left-eye',116],['right-eye',184]]) {
            const eye = this.part(id);
            if (eye) eye.setAttribute('transform',`translate(${x} 139) scale(${eyeScale}) translate(-${x} -139)`);
        }
        return this.getAppearance();
    }

    reset() {
        return this.setAppearance(Avatar.defaults);
    }

    randomize() {
        const next = {};
        for (const [,fields] of Avatar.sections) {
        for (const [key,,values] of fields) next[key] = values[Math.floor(Math.random()*values.length)];
        }
        return this.setAppearance(next);
    }

    setImage(src) {
            const svg = this.root.querySelector('svg');
            if (svg){
                const img = document.createElement('img');
                img.src = src;
                img.style.width = '100%';

                svg.replaceWith(img);
            }
    }

    setMode(mode) {
            this.mode = mode;

            const editor = this.root.querySelector('.avatar-editor');
            if (editor) {
                editor.hidden = mode === 'computer';
            }
    }
 

    createAppearanceInfo() {
        this.appearanceInfo = {};

        const preview = this.root.querySelector('.avatar-preview');
        const visual = document.createElement('div');
        visual.className = 'avatar-visual';

        const info = document.createElement('div');
        info.className = 'avatar-appearance-info';

        this.svg.replaceWith(visual);
        visual.append(this.svg, info);

        this.appearanceInfoElement = info;

        this.appearanceFields = {
            age: ['age'],
            height: ['height'],
            'body type': ['bodyType'],
            skin: ['skin'],
            eyes: ['eyes', 'eyeSize'],
            hairstyle: ['hairstyle', 'hair'],
            top: ['clothing', 'clothes', 'pattern'],
            sleeves: ['sleeves'],
            outerwear: ['outerwear', 'coatColor'],
            bottom: ['bottom', 'bottomLength', 'bottomColor'],
            socks: ['socks', 'sockColor'],
            shoes: ['shoes', 'shoeColor'],
            glasses: ['glasses'],
            hat: ['hat', 'hatColor'],
            scarf: ['scarf', 'scarfColor'],
            jewelry: ['watch', 'necklace', 'ring', 'earrings'],
            belt: ['belt'],
            bag: ['bag', 'bagColor'],
            'facial hair': ['facialHair'],
            freckles: ['freckles'],
            tattoo: ['tattoo']
        };

        for (const [label] of Object.entries(this.appearanceFields)) {
            const row = document.createElement('div');
            row.className = 'avatar-appearance-row';

            const title = document.createElement('strong');
            title.textContent = label + ': ';

            const value = document.createElement('span');
            value.textContent = '—';

            row.append(title, value);
            info.append(row);
        }
    }

    setAppearanceInfo(changes = {}) {
        Object.assign(this.appearanceInfo, changes);

        const rows = this.appearanceInfoElement.children;

        Object.entries(this.appearanceFields).forEach(([label, keys], index) => {
            const accessory = {
                outerwear: 'outerwear',
                hat: 'hat',
                scarf: 'scarf',
                bag: 'bag'
            }[label];

            if (accessory && this.appearanceInfo[accessory] === 'none') {
                rows[index].querySelector('span').textContent = '—';
                return;
            }
            const values = keys
                .filter(key => this.appearanceInfo[key] != null)
                .map(key => {
                    const value = this.appearanceInfo[key];
                    return value === 'yes' ? key : value;
                })
                .filter(value => value !== '' && value !== 'none');

            rows[index].querySelector('span').textContent =
                values.length ? values.join(' ') : '—';
        });

        return {...this.appearanceInfo};
    }

}


// Example: const person = new Avatar({root: document.querySelector('.avatar-builder')});