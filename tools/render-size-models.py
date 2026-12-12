"""Render two original scale models, on the same orthographic camera in Blender.

Run from the project directory
    blender -b --factory-startup --disable-autoexec --offline-mode \\
      --python-exit-code 1 -P tools/render-size-models.py

These are enamel and brass teaching models. There is deliberately no surface
map. The archive provides a radius but cannot tell us how each world looks.
"""

import math
from pathlib import Path

import bpy
from mathutils import Vector


DEST = Path(__file__).resolve().parents[1] / 'src' / 'models'
DEST.mkdir(parents=True, exist_ok=True)


def alloy(name, tint, metal, rough, grain=False):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    tree = material.node_tree
    bsdf = tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*tint, 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if grain:
        # Fine stippling breaks the specular highlight at the rim.
        noise = tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 182
        noise.inputs['Detail'].default_value = 2
        bump = tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.2
        bump.inputs['Distance'].default_value = 0.003
        tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return material


def inlay(name, points, gauge, material, closed=True):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth = gauge
    data.bevel_resolution = 2
    line = data.splines.new('POLY')
    line.points.add(len(points) - 1)
    for vertex, point in zip(line.points, points):
        vertex.co = (*point, 1.0)
    line.use_cyclic_u = closed
    obj = bpy.data.objects.new(name, data)
    data.materials.append(material)
    bpy.context.collection.objects.link(obj)
    return obj


def sphere_point(lon, lat, r=1.0):
    return (r * math.cos(lat) * math.sin(lon), -r * math.cos(lat) * math.cos(lon), r * math.sin(lat))


def model(reference):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    enamel = alloy('Viridian enamel' if reference else 'Satin ochre',
                   (0.027, 0.27, 0.30) if reference else (0.76, 0.294, 0.050), 0.38, 0.43, True)
    pale = alloy('Inlaid silver' if reference else 'Champagne brass',
                 (0.49, 0.925, 0.88) if reference else (1.0, 0.725, 0.35), 0.48, 0.34)
    dark = alloy('Recessed joint', (0.011,0.057,0.059) if reference else (0.158,0.037,0.006), 0.25, 0.47)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=128, radius=1.0)
    ball = bpy.context.object
    ball.name = 'Earth unit' if reference else 'Planet unit'
    ball.data.materials.append(enamel)
    for face in ball.data.polygons:
        face.use_smooth = True
    def mount(piece):
        piece.parent = ball
    # A narrow meridian grid and latitude parallels, equally spaced on both.
    for i in range(8):
        phi = i * math.pi / 8
        mount(inlay('Meridian', [sphere_point(phi, j * math.tau / 240) for j in range(240)],
                    0.0026 if i % 2 else 0.0034, pale))
    for i in range(-5, 6):
        lat = i * math.pi / 12
        mount(inlay('Parallel', [sphere_point(j * math.tau / 240, lat) for j in range(240)],
                    0.0025 if i else 0.0068, pale))
    for side in (-1, 1):
        mount(inlay('Equator bevel', [sphere_point(j * math.tau/256, side*0.015) for j in range(256)],
                    0.0032, dark))
    for j in range(192):
        length = 0.048 if j % 4 == 0 else 0.029
        pts = [sphere_point(j * math.tau/192, a, 1.001) for a in (0.015, length)]
        mount(inlay('Engraved division', pts, 0.0026, pale, False))
    for sign in (-1,1):
        for dist, gauge, mat in [(0.15,0.012,dark),(0.14,0.005,pale),(0.105,0.008,pale),(0.064,0.032,dark)]:
            mount(inlay('Polar cap', [sphere_point(j * math.tau/128,sign*(math.pi/2-dist),1.002)
                                       for j in range(128)], gauge, mat))
    ball.rotation_euler = (0.17,-0.38,0.175)
    camera = bpy.data.cameras.new('Orthographic measurement plate')
    camera.type = 'ORTHO'
    camera.ortho_scale = 2.036
    view = bpy.data.objects.new('View',camera)
    view.location = (0,-6,0)
    view.rotation_euler = (math.pi/2,0,0)
    scene.collection.objects.link(view)
    scene.camera = view
    def light(name, xyz, size, power, rgb):
        data = bpy.data.lights.new(name, 'AREA')
        data.shape = 'DISK'
        data.size = size
        data.energy = power
        data.color = rgb
        lamp = bpy.data.objects.new(name, data)
        lamp.location = xyz
        lamp.rotation_euler = (-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
        scene.collection.objects.link(lamp)
    light('North window', (-3.3,-3.15,4.2), 4, 690,(1,0.911,0.81))
    light('Skyline', (2.65,2.7,0.6), 2.7, 560,(0.55,0.78,1))
    light('Bounce', (3.1,-1.6,-2.65), 4, 45,(1,0.65,0.42))
    light('Pin light', (-1.4,1.6,-1.6), 1.1,130,(0.57,0.84,0.98))
    scene.world=bpy.data.worlds.new('Indigo')
    scene.world.color=(0.042,0.077,0.092)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 40
    scene.cycles.seed = 41
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 94
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.filepath = str(DEST / ('earth.webp' if reference else 'planet.webp'))
    bpy.ops.render.render(write_still=True)


for is_reference in (True, False):
    model(is_reference)
