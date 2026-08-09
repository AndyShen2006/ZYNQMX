proc zynqmx_fail {message} {
  puts stderr "ZYNQMX|ERROR|$message"
  catch {close_project}
  exit 1
}

proc zynqmx_main {request_path} {
  if {![file exists $request_path]} {
    error "请求文件不存在: $request_path"
  }
  source $request_path
  puts "ZYNQMX|START|$::zynqmx_design_name"

  file mkdir [file dirname $::zynqmx_project_directory]
  create_project -force zynqmx $::zynqmx_project_directory -part $::zynqmx_part
  set_property target_language Verilog [current_project]
  source $::zynqmx_system_tcl

  set bd_file [get_files -quiet "*/$::zynqmx_design_name.bd"]
  if {$bd_file eq ""} {
    error "未找到生成的 BD $::zynqmx_design_name"
  }
  generate_target all $bd_file
  set wrapper [make_wrapper -files $bd_file -top]
  add_files -norecurse $wrapper
  update_compile_order -fileset sources_1
  write_hw_platform -fixed -force -file $::zynqmx_xsa_path
  puts "ZYNQMX|DONE|$::zynqmx_design_name|$::zynqmx_xsa_path"
  close_project
}

if {$argc < 1} {
  zynqmx_fail "用法: vivado -mode batch -source generate_bd.tcl -tclargs request.tcl"
}
if {[catch {zynqmx_main [lindex $argv 0]} error_message error_options]} {
  puts stderr [dict get $error_options -errorinfo]
  zynqmx_fail $error_message
}
exit 0
