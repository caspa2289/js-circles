export interface Circle {
    index: number
    radius: number
    velocity: { x: number; y: number }
    color: [number, number, number]
    position: { x: number; y: number }
    aabb?: AABB
}

export interface AABB {
    xlt: number
    ylt: number
    xrt: number
    yrt: number
    xrb: number
    yrb: number
    xlb: number
    ylb: number
}
