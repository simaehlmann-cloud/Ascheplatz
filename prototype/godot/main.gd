extends Node3D
# Positions use the game's x/y pitch coordinates. The z component is height.
const DT := 1.0 / 60.0
const SCALE_FACTOR := 0.045
var pos := Vector3(500, 309, 0)
var velocity := Vector3(620, 50, 94)
var ball: MeshInstance3D
var camera: Camera3D
const SURFACES := {"cage": [78.0,0.56], "grass": [115.0,0.45], "ash": [155.0,0.30], "hall": [55.0,0.68]}
var reference: Array
var shot := 0
var spin := 0.0
var frame := 0
var max_error := 0.0
var headless := false

func part(mesh: Mesh, point: Vector3, color: Color) -> MeshInstance3D:
	var obj := MeshInstance3D.new()
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	obj.mesh = mesh
	obj.material_override = material
	obj.position = point
	add_child(obj)
	return obj

func box(size: Vector3, point: Vector3, color: Color) -> void:
	var mesh := BoxMesh.new()
	mesh.size = size
	part(mesh, point, color)

func _ready() -> void:
	headless = DisplayServer.get_name() == "headless"
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://trajectory.json"))
	if not data is Array or data.size() != 7:
		push_error("Missing or invalid reference")
		set_physics_process(false)
		get_tree().quit(2)
		return
	reference = data
	spin = reference[0]["spin"]
	if headless:
		return
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-49, -32, 0)
	light.shadow_enabled = true
	add_child(light)
	box(Vector3(38, 0.2, 22), Vector3(12,-0.1,0), Color("286552"))
	for side in [-1, 1]:
		box(Vector3(0.13,3,0.13), Vector3(24,1.5,side*3), Color.WHITE)
	box(Vector3(0.13,0.13,6.13), Vector3(24,3,0), Color.WHITE)
	box(Vector3(0.1,0.01,22), Vector3(24,0,0), Color.WHITE)
	part(CapsuleMesh.new(), Vector3(22,1,-1.2), Color("ffc444"))
	var sphere := SphereMesh.new()
	sphere.radius = 0.36
	sphere.height = 0.72
	ball = part(sphere, Vector3(0,0.36,0), Color.WHITE)
	camera = Camera3D.new()
	add_child(camera)
	camera.current = true
	follow_ball()

func follow_ball() -> void:
	ball.position = Vector3(pos.x-500, pos.z, pos.y-309)*SCALE_FACTOR + Vector3.UP*0.36
	camera.position = ball.position + Vector3(-7,4.4,5)
	camera.look_at(ball.position + Vector3(2,0,0))

func _physics_process(_delta: float) -> void:
	if frame >= 60:
		shot = (shot + 1) % reference.size()
		frame = 0
		pos = Vector3(500,309,0)
		velocity = Vector3(620,50,94)
		spin = reference[shot]["spin"]
	var spec: Dictionary = reference[shot]
	var wet: bool = spec["weather"] == "rain"
	var surface: Array = SURFACES[spec["field"]]
	if spin != 0:
		var angle := spin * DT * (1.0 if pos.z > 1 else 0.2)
		var direction := Vector2(velocity.x,velocity.y).rotated(angle)
		velocity.x = direction.x
		velocity.y = direction.y
		spin *= exp(-DT * 1.25)
	pos.x += velocity.x*DT
	pos.y += velocity.y*DT
	if pos.z > 0 or velocity.z > 0:
		velocity.z -= 430*DT
		pos.z += velocity.z*DT
		if pos.z <= 0:
			pos.z = 0
			velocity.z = absf(velocity.z)*float(surface[1])*(0.74 if wet else 1.0)
			if velocity.z < 22:
				velocity.z = 0
			velocity.x *= 0.93
			velocity.y *= 0.93
	var horizontal := Vector2(velocity.x,velocity.y)
	var drag := float(surface[0]) * (0.79 if wet and pos.z <= 1 else 1.0) * DT * (0.12 if pos.z > 1 else 1.0)
	horizontal = horizontal.move_toward(Vector2.ZERO, drag)
	velocity.x = horizontal.x
	velocity.y = horizontal.y
	var sample: Array = spec["samples"][frame]
	max_error = maxf(max_error, pos.distance_to(Vector3(sample[0],sample[1],sample[2])))
	frame += 1
	if not headless:
		follow_ball()
	if frame == 60:
		print(spec["field"], " ", spec["weather"], " max deviation so far: ", max_error)
		if shot == reference.size() - 1:
			print("420 samples checked. Maximum position error: ", max_error)
			if headless:
				set_physics_process(false)
				get_tree().quit(0 if max_error < 0.1 else 1)
