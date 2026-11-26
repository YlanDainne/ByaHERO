$mvnCmd = "C:\Users\Matebook D14 BE\.m2\wrapper\dists\apache-maven-3.9.16\0daed3be3ebd1c706f0e69e8b07c6b73f5cc4ea3dfce72a8d0ec2e849ca2ddb0\bin\mvn.cmd"
if (Get-Command mvn -ErrorAction SilentlyContinue) {
    mvn spring-boot:run
} elseif (Test-Path $mvnCmd) {
    & $mvnCmd spring-boot:run
} else {
    Write-Error "Maven not found. Please install Maven or add it to PATH."
    exit 1
}
