const MODELS = [
    {
        id: 'vxm-165vfni',
        name: 'VXM-165VFNi',
        year: 2015,
        input: 'sd',
        width: 800,
        height: 480,
        format: 'bmp-rgb565',
        files: [
            { path: 'Gathers/Opening.GOP' }
        ],
        instructionKey: 'standard_sd'
    },
    {
        id: 'vxm-217vfni',
        name: 'VXM-217VFNi',
        year: 2020,
        input: 'sd',
        width: 1280,
        height: 720,
        format: 'bmp-rgb565',
        files: [
            { path: 'Gathers/Opening.GOP' },
            { path: 'GathersOP/HD_FREED2016.GOP' },
            { path: 'GathersOP/WVGA_FREED2016.GOP' }
        ],
        instructionKey: 'standard_sd_dual'
    },
    {
        id: 'vxm-234vfi',
        name: 'VXM-234VFi',
        year: 2022,
        input: 'sd',
        width: 1280,
        height: 720,
        format: 'bmp-rgb565',
        files: [
            { path: 'GathersOP/HD_STEPWGN2022.GOP' },
            { path: 'GathersOP/WVGA_STEPWGN2022.GOP' }
        ],
        instructionKey: 'stepwgn_sd'
    },
    {
        id: 'lxm-264zfei',
        name: 'LXM-264ZFEi',
        year: 2024,
        input: 'usb',
        width: 1280,
        height: 720,
        format: 'bmp-rgb565',
        files: [
            { path: 'GathersOP/HD_2024.GOP' },
            { path: 'GathersOP/WVGA_2024.GOP' }
        ],
        instructionKey: 'modern_usb'
    }
];