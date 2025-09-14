import {
    CIRCLE_BOUNCINESS,
    GRAVITY_CONST,
    PHYSICS_ITERATIONS_COUNT,
} from './constants'
import { AABB, Circle } from './types'

const handleWallYCollision = (circle: Circle) => {
    circle.velocity.y *= -CIRCLE_BOUNCINESS
    circle.velocity.x *= CIRCLE_BOUNCINESS
}

const handleWallXCollision = (circle: Circle) => {
    circle.velocity.x *= -CIRCLE_BOUNCINESS
    circle.velocity.y *= CIRCLE_BOUNCINESS
}

const determineBoxCollision = (
    aabb: AABB,
    maxWidth: number,
    maxHeight: number,
    minWidth: number,
    minHeight: number
) => {
    return (
        aabb.xlt <= minWidth ||
        aabb.xlb >= maxWidth ||
        aabb.ylt <= minHeight ||
        aabb.yrb >= maxHeight
    )
}

const handleWallCollisions = (
    circle: Circle,
    maxWidth: number,
    maxHeight: number
) => {
    const isColliding = determineBoxCollision(
        circle.aabb as AABB,
        maxWidth,
        maxHeight,
        0,
        0
    )

    //if it could intersect, check all borders
    //first determine closest point D like so
    //https://stackoverflow.com/questions/1073336/circle-line-segment-collision-detection-algorithm
    //somehow calculate the time of collision from there
    //move the circle to collision point with velocity relative to time, and reflect it

    // console.log(isColliding)
}

const grid: {
    x: number
    y: number
    x1: number
    y1: number
    items: Circle[]
    relevantCells: number[]
}[] = []

const getSpatialGrid = (
    circles: Circle[],
    width: number,
    height: number,
    gridDimension: number
) => {
    const cellHeight = height / gridDimension
    const cellWidth = width / gridDimension

    if (grid.length === 0) {
        for (let i = 0; i < gridDimension; i++) {
            for (let x = 0; x < gridDimension; x++) {
                let relevantCells: number[] = []

                const cellIndex = i * gridDimension + x

                if (cellIndex % gridDimension === 0) {
                    //cell is first in a row
                    if (cellIndex === 0) {
                        //cell is first in first row
                        relevantCells = [1, gridDimension, gridDimension + 1]
                    } else if (
                        //cell is first in last row
                        cellIndex + gridDimension ===
                        gridDimension * gridDimension
                    ) {
                        relevantCells = [
                            cellIndex - gridDimension,
                            cellIndex - gridDimension + 1,
                            cellIndex + 1,
                        ]
                    } else {
                        relevantCells = [
                            cellIndex - gridDimension,
                            cellIndex - gridDimension + 1,
                            cellIndex + 1,
                            cellIndex + gridDimension,
                            cellIndex + gridDimension + 1,
                        ]
                    }
                } else if ((cellIndex + 1) % gridDimension === 0) {
                    //cell is last in a row
                    if (cellIndex === gridDimension - 1) {
                        //cell is last in first row
                        relevantCells = [
                            gridDimension - 2,
                            gridDimension * 2 - 2,
                            gridDimension * 2 - 1,
                        ]
                    } else if (
                        cellIndex ===
                        gridDimension * gridDimension - 1
                    ) {
                        //cell is last in last row
                        relevantCells = [
                            cellIndex - gridDimension - 1,
                            cellIndex - gridDimension,
                            cellIndex - 1,
                        ]
                    } else {
                        relevantCells = [
                            cellIndex - gridDimension - 1,
                            cellIndex - gridDimension,
                            cellIndex - 1,
                            cellIndex + gridDimension - 1,
                            cellIndex + gridDimension,
                        ]
                    }
                } else if (cellIndex - gridDimension < 0) {
                    //cell is in first row
                    relevantCells = [
                        cellIndex - 1,
                        cellIndex + 1,
                        cellIndex + gridDimension - 1,
                        cellIndex + gridDimension,
                        cellIndex + gridDimension + 1,
                    ]
                } else if (
                    cellIndex + gridDimension >=
                    gridDimension * gridDimension
                ) {
                    //cell is in last row
                    relevantCells = [
                        cellIndex - gridDimension - 1,
                        cellIndex - gridDimension,
                        cellIndex - gridDimension + 1,
                        cellIndex - 1,
                        cellIndex + 1,
                    ]
                } else {
                    //cell is not on any of the edges
                    relevantCells = [
                        cellIndex - gridDimension - 1,
                        cellIndex - gridDimension,
                        cellIndex - gridDimension + 1,
                        cellIndex - 1,
                        cellIndex + 1,
                        cellIndex + gridDimension - 1,
                        cellIndex + gridDimension,
                        cellIndex + gridDimension + 1,
                    ]
                }

                grid.push({
                    x: x * cellWidth,
                    y: i * cellHeight,
                    x1: x * cellWidth + cellWidth,
                    y1: i * cellHeight + cellHeight,
                    items: [],
                    relevantCells,
                })
            }
        }
    } else {
        for (let i = 0; i < grid.length; i++) {
            grid[i].items = []
        }
    }

    for (let i = 0; i < circles.length; i++) {
        const { x, y } = circles[i].position
        let gridY = Math.floor(y / cellHeight)
        let gridX = Math.floor(x / cellWidth)

        const gridCellIndex = gridY * gridDimension + gridX
        grid[gridCellIndex].items.push(circles[i])
    }

    return grid
}

const resolveCollision = (
    circle: Circle,
    otherCircle: Circle,
    dx: number,
    dy: number
) => {
    const distance = Math.sqrt(dx * dx + dy * dy)

    const [collisionX, collisionY] = [
        (circle.position.x * otherCircle.radius +
            otherCircle.position.x * circle.radius) /
            (circle.radius + otherCircle.radius),

        (circle.position.y * otherCircle.radius +
            otherCircle.position.y * circle.radius) /
            (circle.radius + otherCircle.radius),
    ]

    const step = circle.radius + otherCircle.radius - distance

    if (step > 0) {
        dx /= distance
        dy /= distance

        circle.position.x -= (dx * step) / 2
        circle.position.y -= (dy * step) / 2
        otherCircle.position.x += (dx * step) / 2
        otherCircle.position.y += (dy * step) / 2
    }

    const reflect = (circle: Circle) => {
        let cX = circle.position.x - collisionX
        let cY = circle.position.y - collisionY

        const cMagnitude = Math.sqrt(cX * cX + cY * cY)

        cX /= cMagnitude
        cY /= cMagnitude

        const dot = circle.velocity.x * cX + circle.velocity.y * cY

        if (dot < 0) {
            cX *= dot * 2
            cY *= dot * 2

            circle.velocity.x -= cX * CIRCLE_BOUNCINESS
            circle.velocity.y -= cY * CIRCLE_BOUNCINESS
        }
    }

    reflect(circle)
    reflect(otherCircle)
}

const determineCollision = (circle: Circle, otherCircle: Circle) => {
    const rad = circle.radius + otherCircle.radius

    let dx = otherCircle.position.x - circle.position.x
    let dy = otherCircle.position.y - circle.position.y

    if (dx * dx + dy * dy <= rad * rad) {
        return { dx, dy }
    }
}

export const tick = (
    circles: Circle[],
    maxWidth: number,
    maxHeight: number,
    gridDimension: number
) => {
    const startTime = performance.now()

    for (let x = 0; x < circles.length; x++) {
        const circle = circles[x]

        const position = circle.position
        const nextPosition = {
            x: position.x + circle.velocity.x,
            y: position.y + circle.velocity.y,
        }

        circle.aabb = {
            xlt: position.x - circle.radius,
            ylt: position.y - circle.radius,
            xrt: nextPosition.x - circle.radius,
            yrt: nextPosition.y - circle.radius,
            xrb: position.x + circle.radius,
            yrb: position.y + circle.radius,
            xlb: nextPosition.x + circle.radius,
            ylb: nextPosition.y + circle.radius,
        }

        handleWallCollisions(circle, maxWidth, maxHeight)

        circle.velocity.y += GRAVITY_CONST
        circle.position.x += circle.velocity.x
        circle.position.y += circle.velocity.y
    }

    // const grid = getSpatialGrid(circles, maxWidth, maxHeight, gridDimension)

    // for (let y = 0; y < grid.length; y++) {
    //     const cell = grid[y]
    //     for (let ci = 0; ci < cell.items.length; ci++) {
    //         const circle = cell.items[ci]
    //         for (let x = 0; x < cell.items.length; x++) {
    //             if (x === ci) continue

    //             const otherCircle = cell.items[x]

    //             const collisionData = determineCollision(circle, otherCircle)

    //             if (collisionData) {
    //                 resolveCollision(
    //                     circle,
    //                     otherCircle,
    //                     collisionData.dx,
    //                     collisionData.dy
    //                 )
    //             }
    //         }

    //         const {
    //             x: xCollision,
    //             y: yCollision,
    //             x1: x1Collision,
    //             y1: y1Collision,
    //         } = determineBoxCollisions(circle, cell.x, cell.y, cell.x1, cell.y1)

    //         //skip adjacent cells check if circle is fully contined within own cell
    //         //in best case gets a 20% speed up, worst case - nothing
    //         if (xCollision || yCollision || x1Collision || y1Collision) {
    //             for (let v = 0; v < cell.relevantCells.length; v++) {
    //                 const relevantCell = grid[cell.relevantCells[v]]
    //                 for (let z = 0; z < relevantCell.items.length; z++) {
    //                     const otherCircle = relevantCell.items[z]
    //                     const collisionData = determineCollision(
    //                         circle,
    //                         otherCircle
    //                     )
    //                     if (collisionData) {
    //                         resolveCollision(
    //                             circle,
    //                             otherCircle,
    //                             collisionData.dx,
    //                             collisionData.dy
    //                         )
    //                     }
    //                 }
    //             }
    //         }
    //     }
    // }

    return performance.now() - startTime
}
