const bcrypt = require('bcryptjs');

async function testPassword() {
    const password = 'admin123';
    
    // Generar un nuevo hash
    const newHash = await bcrypt.hash(password, 10);
    console.log('🔐 Nuevo hash para "admin123":');
    console.log(newHash);
    
    // Probar hashes conocidos
    const knownHashes = [
        '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
        '$2a$10$xQx7p8LqI8Rf9L.hHhKqG.3vGjKGz8K1Y2Z3C4V5B6N7M8Q9R0S1T2'
    ];
    
    console.log('\n🧪 Probando hashes conocidos:');
    for (let i = 0; i < knownHashes.length; i++) {
        const isValid = await bcrypt.compare(password, knownHashes[i]);
        console.log(`Hash ${i + 1}: ${isValid ? '✅ VÁLIDO' : '❌ INVÁLIDO'}`);
    }
    
    // Probar el nuevo hash
    const isNewHashValid = await bcrypt.compare(password, newHash);
    console.log(`Nuevo hash: ${isNewHashValid ? '✅ VÁLIDO' : '❌ INVÁLIDO'}`);
    
    console.log('\n📋 SQL para actualizar:');
    console.log(`UPDATE usuarios SET password = '${newHash}' WHERE email = 'superadmin@utn.com';`);
}

testPassword().catch(console.error);