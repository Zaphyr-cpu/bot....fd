const { REST, Routes } = require('discord.js');
const config = require('./config.json');

const rest = new REST({ version: '10' }).setToken(config.token);

async function forceCleanAllCommands() {
    try {
        console.log('🚨 LIMPIEZA FORZADA DE COMANDOS');
        console.log('================================');
        
        // 1. LIMPIAR COMANDOS GLOBALES
        console.log('\n📦 Limpiando comandos GLOBALES...');
        const globalCommands = await rest.get(
            Routes.applicationCommands(config.clientId)
        );
        
        if (globalCommands.length > 0) {
            for (const command of globalCommands) {
                await rest.delete(
                    Routes.applicationCommand(config.clientId, command.id)
                );
                console.log(`🗑️ [GLOBAL] Eliminado: ${command.name}`);
            }
            console.log(`✅ ${globalCommands.length} comandos globales eliminados`);
        } else {
            console.log('✅ No hay comandos globales');
        }
        
        // 2. LIMPIAR COMANDOS DE GUILD (SERVIDOR)
        console.log('\n📦 Limpiando comandos del SERVIDOR...');
        const guildCommands = await rest.get(
            Routes.applicationGuildCommands(config.clientId, config.guildId)
        );
        
        if (guildCommands.length > 0) {
            for (const command of guildCommands) {
                await rest.delete(
                    Routes.applicationGuildCommand(config.clientId, config.guildId, command.id)
                );
                console.log(`🗑️ [GUILD] Eliminado: ${command.name}`);
            }
            console.log(`✅ ${guildCommands.length} comandos de servidor eliminados`);
        } else {
            console.log('✅ No hay comandos de servidor');
        }
        
        // 3. VERIFICAR QUE QUEDÓ LIMPIO
        console.log('\n🔍 Verificando limpieza final...');
        const finalGlobal = await rest.get(Routes.applicationCommands(config.clientId));
        const finalGuild = await rest.get(Routes.applicationGuildCommands(config.clientId, config.guildId));
        
        console.log(`📊 Comandos globales restantes: ${finalGlobal.length}`);
        console.log(`📊 Comandos de servidor restantes: ${finalGuild.length}`);
        
        if (finalGlobal.length === 0 && finalGuild.length === 0) {
            console.log('\n✅ TODO LIMPIO! Ahora reinicia el bot');
        } else {
            console.log('\n⚠️ Quedan comandos sin eliminar. Ejecuta de nuevo el script');
        }
        
    } catch (error) {
        console.error('❌ ERROR:', error);
    }
}

forceCleanAllCommands();