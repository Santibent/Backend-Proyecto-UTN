const fs = require('fs');
const path = require('path');

console.log('🔍 Verificando estructura del proyecto...\n');

// Verificar archivos principales
const requiredFiles = [
    'src/index.js',
    'src/config/database.js',
    'src/controllers/userController.js',
    'src/controllers/productController.js',
    'src/controllers/orderController.js',
    'src/routes/userRoutes.js',
    'src/routes/productRoutes.js',
    'src/routes/orderRoutes.js',
    'src/middleware/auth.js',
    'src/utils/auth.js',
    'docker-compose.yml',
    'init.sql',
    '.env',
    'package.json'
];

let allFilesExist = true;

requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file}`);
    } else {
        console.log(`❌ ${file} - FALTA`);
        allFilesExist = false;
    }
});

console.log('\n🔍 Verificando contenido de package.json...');

try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const requiredDeps = ['express', 'mysql2', 'bcryptjs', 'jsonwebtoken', 'cors', 'dotenv'];
    
    requiredDeps.forEach(dep => {
        if (packageJson.dependencies && packageJson.dependencies[dep]) {
            console.log(`✅ ${dep}: ${packageJson.dependencies[dep]}`);
        } else {
            console.log(`❌ ${dep} - FALTA`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log(`❌ Error leyendo package.json: ${error.message}`);
    allFilesExist = false;
}

console.log('\n🔍 Verificando archivo .env...');

try {
    const envContent = fs.readFileSync('.env', 'utf8');
    const requiredEnvVars = ['PORT', 'DB_HOST', 'DB_PORT', 'JWT_SECRET'];
    
    requiredEnvVars.forEach(envVar => {
        if (envContent.includes(`${envVar}=`)) {
            console.log(`✅ ${envVar} configurado`);
        } else {
            console.log(`❌ ${envVar} - FALTA`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log(`❌ Error leyendo .env: ${error.message}`);
    allFilesExist = false;
}

console.log('\n' + '='.repeat(50));

if (allFilesExist) {
    console.log('✅ ¡Estructura del proyecto correcta!');
    console.log('\n📋 Próximos pasos:');
    console.log('1. npm install');
    console.log('2. docker-compose up -d');
    console.log('3. npm run dev');
} else {
    console.log('❌ Hay archivos faltantes. Revisa la estructura.');
}

console.log('='.repeat(50));